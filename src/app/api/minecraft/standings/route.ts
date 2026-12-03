import { NextResponse } from 'next/server';
import { getBridgeAuthorizationError } from '@/lib/minecraft-bridge';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const VISIBLE_EVENT_STATUSES = ['registration', 'bracket_live', 'completed'] as const;

export async function GET(request: Request) {
  const authorizationError = getBridgeAuthorizationError(request);
  if (authorizationError) return authorizationError;

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const [eventRes, serverStateRes, activeWeekRes] = await Promise.all([
    supabase
      .from('championship_events')
      .select('id, season_number, week_number, title, level_cap, status')
      .in('status', [...VISIBLE_EVENT_STATUSES])
      .order('season_number', { ascending: false })
      .order('week_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('minecraft_server_state').select('*').eq('id', 'main').maybeSingle(),
    supabase
      .from('cobblemon_weeks')
      .select('week_number, level_cap, title, status')
      .eq('status', 'active')
      .order('week_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (eventRes.error) {
    console.error('Failed to read active Minecraft championship:', eventRes.error);
    return NextResponse.json({ error: 'championship_read_failed' }, { status: 502 });
  }

  const serverStatePayload = {
    smpStarted: serverStateRes.data?.smp_started ?? false,
    activeWeek: activeWeekRes.data?.week_number ?? serverStateRes.data?.active_week ?? 1,
    activeLevelCap: activeWeekRes.data?.level_cap ?? serverStateRes.data?.active_level_cap ?? 20,
    enabledGenerations: (serverStateRes.data?.enabled_generations as Record<string, boolean>) ?? {},
  };

  const event = eventRes.data;
  if (!event) {
    return NextResponse.json(
      { event: null, standings: [], matches: [], serverState: serverStatePayload },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const [standingsRes, matchesRes] = await Promise.all([
    supabase
      .from('championship_standings')
      .select('profile_id, display_name, username, seed, played, wins, draws, losses, points')
      .eq('event_id', event.id)
      .order('points', { ascending: false })
      .order('wins', { ascending: false })
      .order('seed', { ascending: true })
      .limit(7),
    supabase
      .from('championship_matches')
      .select('id, stage, round_number, match_number, player_a_profile_id, player_b_profile_id, status, winner_profile_id, is_draw')
      .eq('event_id', event.id)
      .order('stage', { ascending: true })
      .order('round_number', { ascending: true })
      .order('match_number', { ascending: true }),
  ]);

  if (standingsRes.error) {
    console.error('Failed to read Minecraft championship standings:', standingsRes.error);
    return NextResponse.json({ error: 'standings_read_failed' }, { status: 502 });
  }

  const standings = standingsRes.data ?? [];
  const matches = matchesRes.data ?? [];

  const profileIds = Array.from(
    new Set([
      ...standings.map((s) => s.profile_id),
      ...matches.flatMap((m) => [m.player_a_profile_id, m.player_b_profile_id]),
    ])
  );

  const [accountsRes, profilesRes] = await Promise.all([
    profileIds.length
      ? supabase.from('minecraft_accounts').select('minecraft_uuid, profile_id').in('profile_id', profileIds)
      : { data: [], error: null },
    profileIds.length
      ? supabase.from('profiles').select('id, display_name, username').in('id', profileIds)
      : { data: [], error: null },
  ]);

  if (accountsRes.error) {
    console.error('Failed to read Minecraft account links:', accountsRes.error);
    return NextResponse.json({ error: 'account_read_failed' }, { status: 502 });
  }

  const uuidsByProfile = new Map(
    (accountsRes.data ?? []).map(({ profile_id, minecraft_uuid }) => [profile_id, minecraft_uuid])
  );
  const profilesById = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  );

  return NextResponse.json(
    {
      event: {
        seasonNumber: event.season_number,
        weekNumber: event.week_number,
        title: event.title,
        levelCap: event.level_cap,
        status: event.status,
      },
      serverState: serverStatePayload,
      standings: standings.slice(0, 6).map((row) => ({
        minecraftUuid: uuidsByProfile.get(row.profile_id) ?? null,
        displayName: row.display_name,
        username: row.username,
        seed: row.seed,
        played: row.played,
        wins: row.wins,
        draws: row.draws,
        losses: row.losses,
        points: row.points,
      })),
      matches: matches.map((m) => {
        const pA = profilesById.get(m.player_a_profile_id);
        const pB = profilesById.get(m.player_b_profile_id);
        const winner = m.winner_profile_id ? profilesById.get(m.winner_profile_id) : null;
        return {
          id: m.id,
          stage: m.stage,
          roundNumber: m.round_number,
          matchNumber: m.match_number,
          playerAUuid: uuidsByProfile.get(m.player_a_profile_id) ?? null,
          playerAName: pA?.display_name ?? pA?.username ?? 'Treinador A',
          playerBUuid: uuidsByProfile.get(m.player_b_profile_id) ?? null,
          playerBName: pB?.display_name ?? pB?.username ?? 'Treinador B',
          status: m.status,
          winnerName: winner?.display_name ?? winner?.username ?? null,
          isDraw: m.is_draw,
        };
      }),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
