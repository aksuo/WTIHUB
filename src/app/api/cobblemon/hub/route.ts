import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json(
      {
        configured: false,
        smps: [],
        weeks: [],
        profiles: [],
        players: [],
        liveTeams: [],
        results: [],
        serverState: null,
        championship: null,
        championshipsByWeek: {},
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { searchParams } = new URL(request.url);
  const weekParam = searchParams.get('week');
  const requestedWeek = weekParam ? Number(weekParam) : null;

  const [
    smpsRes,
    weeksRes,
    profilesRes,
    playersRes,
    liveTeamsRes,
    resultsRes,
    serverStateRes,
    eventsRes,
  ] = await Promise.all([
    supabase.from('smps').select('*').order('display_order', { ascending: true }),
    supabase.from('cobblemon_weeks').select('*').order('week_number', { ascending: true }),
    supabase.from('profiles').select('id, username, display_name, avatar_url, role').order('display_name', { ascending: true }),
    supabase.from('cobblemon_players').select('*').order('points', { ascending: false }),
    supabase.from('minecraft_live_teams').select('*').order('updated_at', { ascending: false }),
    supabase.from('cobblemon_results').select('*').order('position', { ascending: true }),
    supabase.from('minecraft_server_state').select('*').eq('id', 'main').maybeSingle(),
    supabase
      .from('championship_events')
      .select('*')
      .neq('status', 'cancelled')
      .order('season_number', { ascending: false })
      .order('week_number', { ascending: false }),
  ]);

  const queryErrors = [
    ['SMPs', smpsRes.error],
    ['league weeks', weeksRes.error],
    ['profiles', profilesRes.error],
    ['players', playersRes.error],
    ['live teams', liveTeamsRes.error],
    ['results', resultsRes.error],
    ['server state', serverStateRes.error],
    ['championship events', eventsRes.error],
  ] as const;
  const failedQuery = queryErrors.find(([, error]) => error !== null);
  if (failedQuery) {
    console.error(`Failed to load Cobblemon hub ${failedQuery[0]}:`, failedQuery[1]);
    return NextResponse.json({ error: 'hub_data_unavailable' }, { status: 502 });
  }

  const events = eventsRes.data ?? [];
  const activeEvent =
    (requestedWeek
      ? events.find((e) => e.week_number === requestedWeek)
      : events.find((e) => ['registration', 'bracket_live'].includes(e.status)) ??
        events[0]) ?? null;

  let participants: unknown[] = [];
  let matches: unknown[] = [];
  let standings: unknown[] = [];

  if (activeEvent) {
    const [partRes, matchRes, standRes] = await Promise.all([
      supabase
        .from('championship_participants')
        .select('*')
        .eq('event_id', activeEvent.id)
        .order('seed', { ascending: true }),
      supabase
        .from('championship_matches')
        .select('*')
        .eq('event_id', activeEvent.id)
        .order('stage', { ascending: true })
        .order('round_number', { ascending: true })
        .order('match_number', { ascending: true }),
      supabase
        .from('championship_standings')
        .select('*')
        .eq('event_id', activeEvent.id)
        .order('points', { ascending: false })
        .order('wins', { ascending: false })
        .order('seed', { ascending: true }),
    ]);

    const relatedQueryErrors = [
      ['participants', partRes.error],
      ['matches', matchRes.error],
      ['standings', standRes.error],
    ] as const;
    const failedRelatedQuery = relatedQueryErrors.find(([, error]) => error !== null);
    if (failedRelatedQuery) {
      console.error(`Failed to load Cobblemon championship ${failedRelatedQuery[0]}:`, failedRelatedQuery[1]);
      return NextResponse.json({ error: 'hub_championship_unavailable' }, { status: 502 });
    }

    participants = partRes.data ?? [];
    matches = matchRes.data ?? [];
    standings = standRes.data ?? [];
  }

  // Also fetch standings summary per week so main page scoreboards show real standings
  const eventIds = events.map((e) => e.id);
  const allStandingsRes = eventIds.length
    ? await supabase
        .from('championship_standings')
        .select('*')
        .in('event_id', eventIds)
        .order('points', { ascending: false })
        .order('wins', { ascending: false })
    : { data: [], error: null };

  if (allStandingsRes.error) {
    console.error('Failed to load Cobblemon championship summaries:', allStandingsRes.error);
    return NextResponse.json({ error: 'hub_standings_unavailable' }, { status: 502 });
  }

  const championshipsByWeek: Record<
    number,
    { event: (typeof events)[number]; standings: NonNullable<typeof allStandingsRes.data> }
  > = {};

  for (const ev of events) {
    if (!championshipsByWeek[ev.week_number]) {
      championshipsByWeek[ev.week_number] = {
        event: ev,
        standings: (allStandingsRes.data ?? []).filter((s) => s.event_id === ev.id),
      };
    }
  }

  return NextResponse.json(
    {
      configured: true,
      smps: smpsRes.data ?? [],
      weeks: weeksRes.data ?? [],
      profiles: profilesRes.data ?? [],
      players: playersRes.data ?? [],
      liveTeams: liveTeamsRes.data ?? [],
      results: resultsRes.data ?? [],
      serverState: serverStateRes.data ?? null,
      championship: activeEvent
        ? {
            event: activeEvent,
            participants,
            matches,
            standings,
          }
        : null,
      championshipsByWeek,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
