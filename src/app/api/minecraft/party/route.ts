import { NextResponse } from 'next/server';
import {
  getBridgeAuthorizationError,
  parsePartySyncPayload,
  readBridgeJson,
} from '@/lib/minecraft-bridge';
import {
  createSupabasePublicServerClient,
  createSupabaseServiceClient,
} from '@/infrastructure/supabase/server-client';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type MinecraftProfileMapResult =
  | { ok: true; mappings: Map<string, string> }
  | { ok: false; error: 'minecraft_profile_map_not_configured' | 'minecraft_profile_map_invalid' };

function readMinecraftProfileMappings(): MinecraftProfileMapResult {
  const rawMappings = process.env.MINECRAFT_PROFILE_LINKS;
  if (!rawMappings) {
    return { ok: false, error: 'minecraft_profile_map_not_configured' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawMappings) as unknown;
  } catch {
    return { ok: false, error: 'minecraft_profile_map_invalid' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'minecraft_profile_map_invalid' };
  }

  const mappings = new Map<string, string>();
  const mappedProfiles = new Set<string>();
  for (const [minecraftUsername, profileUsername] of Object.entries(parsed)) {
    if (
      !/^[a-z0-9_]{1,16}$/i.test(minecraftUsername)
      || typeof profileUsername !== 'string'
      || !/^[a-z0-9_]{1,32}$/i.test(profileUsername)
    ) {
      return { ok: false, error: 'minecraft_profile_map_invalid' };
    }

    const normalizedMinecraftUsername = minecraftUsername.toLowerCase();
    const normalizedProfileUsername = profileUsername.toLowerCase();
    if (mappings.has(normalizedMinecraftUsername) || mappedProfiles.has(normalizedProfileUsername)) {
      return { ok: false, error: 'minecraft_profile_map_invalid' };
    }

    mappings.set(normalizedMinecraftUsername, normalizedProfileUsername);
    mappedProfiles.add(normalizedProfileUsername);
  }

  return mappings.size > 0
    ? { ok: true, mappings }
    : { ok: false, error: 'minecraft_profile_map_invalid' };
}

export async function GET() {
  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const { data: teams, error: teamsError } = await supabase
    .from('minecraft_live_teams')
    .select('profile_id, team, updated_at')
    .order('updated_at', { ascending: false });

  if (teamsError) {
    console.error('Failed to read Minecraft live teams:', teamsError);
    return NextResponse.json({ error: 'team_read_failed' }, { status: 502 });
  }
  if (teams.length === 0) {
    return NextResponse.json({ teams: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const profileIds = teams.map(({ profile_id }) => profile_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, username')
    .in('id', profileIds);

  if (profilesError) {
    console.error('Failed to read Minecraft team profiles:', profilesError);
    return NextResponse.json({ error: 'profile_read_failed' }, { status: 502 });
  }

  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  return NextResponse.json(
    {
      teams: teams.map((entry) => {
        const profile = profilesById.get(entry.profile_id);
        return {
          profileId: entry.profile_id,
          displayName: profile?.display_name ?? profile?.username ?? 'Treinador',
          username: profile?.username ?? null,
          team: entry.team,
          updatedAt: entry.updated_at,
        };
      }),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  const authorizationError = getBridgeAuthorizationError(request);
  if (authorizationError) return authorizationError;

  const parsedBody = await readBridgeJson(request);
  if (!parsedBody.ok) return parsedBody.response;

  const party = parsePartySyncPayload(parsedBody.value);
  if (!party) {
    return NextResponse.json(
      { error: 'invalid_party_payload' },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const profileMappings = readMinecraftProfileMappings();
  if (!profileMappings.ok) {
    console.error('Minecraft profile mapping is unavailable or invalid:', profileMappings.error);
    return NextResponse.json({ error: profileMappings.error }, { status: 503 });
  }

  const profileUsername = profileMappings.mappings.get(party.minecraftUsername);
  if (!profileUsername) {
    return NextResponse.json({ error: 'minecraft_player_not_allowed' }, { status: 403 });
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', profileUsername)
    .maybeSingle();

  if (profileError) {
    console.error('Failed to resolve WTI profile for Minecraft player:', profileError);
    return NextResponse.json({ error: 'profile_lookup_failed' }, { status: 502 });
  }
  if (!profile) {
    return NextResponse.json({ error: 'wti_profile_not_found' }, { status: 404 });
  }

  const [uuidLinkResult, profileLinkResult] = await Promise.all([
    supabase
      .from('minecraft_accounts')
      .select('profile_id')
      .eq('minecraft_uuid', party.minecraftUuid)
      .maybeSingle(),
    supabase
      .from('minecraft_accounts')
      .select('minecraft_uuid')
      .eq('profile_id', profile.id)
      .maybeSingle(),
  ]);

  if (uuidLinkResult.error || profileLinkResult.error) {
    console.error(
      'Failed to check Minecraft account link:',
      uuidLinkResult.error ?? profileLinkResult.error
    );
    return NextResponse.json({ error: 'account_lookup_failed' }, { status: 502 });
  }

  const uuidLink = uuidLinkResult.data;
  const profileLink = profileLinkResult.data;
  if (
    (uuidLink && uuidLink.profile_id !== profile.id)
    || (profileLink && profileLink.minecraft_uuid !== party.minecraftUuid)
  ) {
    return NextResponse.json({ error: 'minecraft_account_link_conflict' }, { status: 409 });
  }

  if (!uuidLink && !profileLink) {
    const { error: linkError } = await supabase
      .from('minecraft_accounts')
      .insert({ minecraft_uuid: party.minecraftUuid, profile_id: profile.id });

    if (linkError) {
      if (linkError.code !== '23505') {
        console.error('Failed to create Minecraft account link:', linkError);
        return NextResponse.json({ error: 'account_link_failed' }, { status: 502 });
      }

      const [retryUuidLink, retryProfileLink] = await Promise.all([
        supabase
          .from('minecraft_accounts')
          .select('profile_id')
          .eq('minecraft_uuid', party.minecraftUuid)
          .maybeSingle(),
        supabase
          .from('minecraft_accounts')
          .select('minecraft_uuid')
          .eq('profile_id', profile.id)
          .maybeSingle(),
      ]);

      if (retryUuidLink.error || retryProfileLink.error) {
        console.error(
          'Failed to verify concurrent Minecraft account link:',
          retryUuidLink.error ?? retryProfileLink.error
        );
        return NextResponse.json({ error: 'account_lookup_failed' }, { status: 502 });
      }

      if (
        retryUuidLink.data?.profile_id !== profile.id
        || retryProfileLink.data?.minecraft_uuid !== party.minecraftUuid
      ) {
        return NextResponse.json({ error: 'minecraft_account_link_conflict' }, { status: 409 });
      }
    }
  }

  const { data: syncedTeam, error: syncError } = await supabase
    .from('minecraft_live_teams')
    .upsert(
      { profile_id: profile.id, team: party.team },
      { onConflict: 'profile_id' }
    )
    .select('updated_at')
    .single();

  if (syncError) {
    console.error('Failed to update Minecraft live team:', syncError);
    return NextResponse.json({ error: 'team_sync_failed' }, { status: 502 });
  }

  return NextResponse.json({ syncedAt: syncedTeam.updated_at });
}
