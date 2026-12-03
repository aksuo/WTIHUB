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

  const { data: account, error: accountError } = await supabase
    .from('minecraft_accounts')
    .select('profile_id')
    .eq('minecraft_uuid', party.minecraftUuid)
    .maybeSingle();

  if (accountError) {
    console.error('Failed to resolve Minecraft account link:', accountError);
    return NextResponse.json({ error: 'account_lookup_failed' }, { status: 502 });
  }
  if (!account) {
    return NextResponse.json({ error: 'minecraft_account_not_linked' }, { status: 404 });
  }

  const { data: updatedTeam, error: updateError } = await supabase
    .from('minecraft_live_teams')
    .upsert(
      { profile_id: account.profile_id, team: party.team },
      { onConflict: 'profile_id' }
    )
    .select('updated_at')
    .single();

  if (updateError) {
    console.error('Failed to update Minecraft live team:', updateError);
    return NextResponse.json({ error: 'team_sync_failed' }, { status: 502 });
  }

  return NextResponse.json({ syncedAt: updatedTeam.updated_at });
}
