'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Crown,
  Lock,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { BattleSprite } from '@/components/cobblemon/battle-sprite';
import {
  ChampionshipBracket,
  type BracketParticipant,
  type BracketMatch,
  type BracketProfile,
  type BracketStanding,
  type ChampionshipLoot,
} from '@/components/cobblemon/championship-bracket';
import { CobblemonWeek, PokemonTeamMember } from '@/domain/entities/cobblemon';
import { readWeekTeam } from '@/infrastructure/local/week-team-storage';
import { isSupabaseConfigured, supabaseClient } from '@/infrastructure/supabase/client';
import { cn } from '@/lib/utils';

type LeagueStyle = 'pokeball' | 'greatball' | 'ultraball' | 'masterball';

interface LeagueConfig {
  weekNumber: number;
  name: string;
  teaser: string;
  style: LeagueStyle;
  cap: number;
  ballImg: string;
  bgImg: string;
}

const LEAGUES: readonly LeagueConfig[] = [
  {
    weekNumber: 1,
    name: 'Poké Ball League',
    teaser: 'Estreia na clareira verde com espécies iniciais e teto de nível 20.',
    style: 'pokeball',
    cap: 20,
    ballImg: '/images/balls/poke-ball.png',
    bgImg: '/images/leagues/week1-forest-bg.jpg',
  },
  {
    weekNumber: 2,
    name: 'Great Ball League',
    teaser: 'Evoluções intermediárias liberadas na arena elétrica de alta voltagem.',
    style: 'greatball',
    cap: 35,
    ballImg: '/images/balls/great-ball.png',
    bgImg: '/images/leagues/week2-electric-bg.jpg',
  },
  {
    weekNumber: 3,
    name: 'Ultra Ball League',
    teaser: 'Formas finais no campo vulcânico com confrontos de alta intensidade.',
    style: 'ultraball',
    cap: 50,
    ballImg: '/images/balls/ultra-ball.png',
    bgImg: '/images/leagues/week3-ultra-bg.jpg',
  },
  {
    weekNumber: 4,
    name: 'Master Ball League',
    teaser: 'Cap 70, aura psíquica e até 1 Lendário permitido na grande final da WTI.',
    style: 'masterball',
    cap: 70,
    ballImg: '/images/balls/master-ball.png',
    bgImg: '/images/leagues/week4-master-cup-bg.jpg',
  },
] as const;

const battleMon = (
  species: string,
  level: number,
  isShiny = false
): PokemonTeamMember => ({
  species,
  level,
  gender: 'M',
  isShiny,
  moves: [],
});

const LEAGUE_DECORATIONS: Record<number, { left: PokemonTeamMember[]; right: PokemonTeamMember[] }> = {
  1: {
    left: [battleMon('nidorino', 20)],
    right: [battleMon('gengar', 20)],
  },
  2: {
    left: [battleMon('magmar', 35)],
    right: [battleMon('electabuzz', 35)],
  },
  3: {
    left: [battleMon('tyranitar', 50)],
    right: [battleMon('duraludon', 50)],
  },
  4: {
    left: [battleMon('rayquaza', 70)],
    right: [battleMon('deoxys', 70)],
  },
};

interface HubApiResponse {
  configured: boolean;
  weeks: Array<{
    id: string;
    week_number: number;
    title: string;
    level_cap: number;
    status: 'active' | 'locked' | 'finished';
    art_url: string | null;
    rules: any[];
    allowed_things: any[];
    start_date: string | null;
    end_date: string | null;
    created_at: string;
    updated_at: string;
  }>;
  profiles: BracketProfile[];
  players: Array<{
    id: string;
    profile_id: string;
    week_id: string;
    points: number;
    team: PokemonTeamMember[];
  }>;
  liveTeams: Array<{
    profile_id: string;
    team: PokemonTeamMember[];
  }>;
  championship: {
    event: {
      id: string;
      week_number: number;
      title: string;
      status: string;
      loot: ChampionshipLoot;
    };
    participants: BracketParticipant[];
    matches: BracketMatch[];
    standings: BracketStanding[];
  } | null;
  championshipsByWeek: Record<
    number,
    {
      event: { id: string; title: string; status: string };
      standings: BracketStanding[];
    }
  >;
  serverState: {
    smp_started: boolean;
    active_week: number;
    active_level_cap: number;
  } | null;
}

export default function CobblemonPage() {
  const [hubData, setHubData] = useState<HubApiResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [localTeamsByWeek, setLocalTeamsByWeek] = useState<Record<number, PokemonTeamMember[]>>({});
  const [countdownTarget, setCountdownTarget] = useState<number | null>(null);

  const [showUserTeams, setShowUserTeams] = useState(false);
  const [leftProfileId, setLeftProfileId] = useState<string>('my-team');
  const [rightProfileId, setRightProfileId] = useState<string>('');

  const loadHub = useCallback(async () => {
    try {
      const res = await fetch('/api/cobblemon/hub', { cache: 'no-store' });
      if (!res.ok) throw new Error('hub_api_unavailable');
      const json = (await res.json()) as HubApiResponse;
      setHubData(json);
      setLoadError(null);

      if (json.profiles.length > 0 && !rightProfileId) {
        setRightProfileId(json.profiles[0].id);
      }
    } catch {
      setLoadError('Não foi possível carregar os dados da Copa. Verifique a conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [rightProfileId]);

  useEffect(() => {
    loadHub();

    const stored: Record<number, PokemonTeamMember[]> = {};
    for (const wk of [1, 2, 3, 4]) {
      const t = readWeekTeam(wk);
      if (t) stored[wk] = t;
    }
    setLocalTeamsByWeek(stored);

  }, [loadHub]);

  useEffect(() => {
    if (!isSupabaseConfigured || !hubData?.configured) return;

    const channel = supabaseClient
      .channel('copa-cobblemon-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cobblemon_weeks' }, () => loadHub())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'championship_events' }, () => loadHub())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'championship_matches' }, () => loadHub())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'minecraft_live_teams' }, () => loadHub())
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [loadHub, hubData?.configured]);

  const resolvedWeeks: CobblemonWeek[] =
    hubData?.configured
      ? hubData.weeks.map(
          (row) =>
            new CobblemonWeek({
              id: row.id,
              weekNumber: row.week_number,
              title: row.title,
              levelCap: row.level_cap,
              status: row.status,
              artUrl: row.art_url,
              rules: row.rules ?? [],
              allowedThings: row.allowed_things ?? [],
              startDate: row.start_date ? new Date(row.start_date) : null,
              endDate: row.end_date ? new Date(row.end_date) : null,
              createdAt: new Date(row.created_at),
              updatedAt: new Date(row.updated_at),
            })
        )
      : [];

  const activeWeek = resolvedWeeks.find((w) => w.isActive);
  const activeLeague =
    activeWeek
      ? LEAGUES.find((l) => l.weekNumber === activeWeek.weekNumber) ?? null
      : null;
  const nextLeague = activeWeek
    ? LEAGUES.find((l) => l.weekNumber === activeWeek.weekNumber + 1)
    : null;

  useEffect(() => {
    if (!activeWeek) {
      setCountdownTarget(null);
    } else if (activeWeek.endDate) {
      setCountdownTarget(activeWeek.endDate.getTime());
    } else {
      setCountdownTarget(null);
    }
  }, [activeWeek?.weekNumber, activeWeek?.endDate]);

  const profiles = hubData?.profiles ?? [];
  const liveTeamsMap = new Map(
    (hubData?.liveTeams ?? []).map((entry) => [entry.profile_id, entry.team ?? []])
  );

  const resolveMatchup = (
    week: CobblemonWeek
  ): {
    left: PokemonTeamMember[];
    right: PokemonTeamMember[];
    leftScore?: { name: string; points: number };
    rightScore?: { name: string; points: number };
  } => {
    if (!showUserTeams) {
      return LEAGUE_DECORATIONS[week.weekNumber] ?? LEAGUE_DECORATIONS[1];
    }

    const weekStandings = hubData?.championshipsByWeek?.[week.weekNumber]?.standings ?? [];
    const weekPlayers = (hubData?.players ?? []).filter((p) => p.week_id === week.id);

    const resolveSide = (key: string): { name: string; points: number; team: PokemonTeamMember[] } => {
      if (key === 'my-team') {
        return {
          name: 'Seu Time',
          points: 0,
          team: localTeamsByWeek[week.weekNumber] ?? [],
        };
      }
      const profile = profiles.find((p) => p.id === key);
      const standing = weekStandings.find((s) => s.profile_id === key);
      const weekPlayer = weekPlayers.find((p) => p.profile_id === key);
      const liveTeam = liveTeamsMap.get(key);
      return {
        name: profile?.display_name ?? profile?.username ?? 'Treinador',
        points: standing?.points ?? weekPlayer?.points ?? 0,
        team: (weekPlayer?.team?.length ? weekPlayer.team : liveTeam) ?? [],
      };
    };

    const leftSide = resolveSide(leftProfileId);
    const rightSide = resolveSide(rightProfileId || profiles[0]?.id || '');

    return {
      left: leftSide.team,
      right: rightSide.team,
      leftScore: { name: leftSide.name, points: leftSide.points },
      rightScore: { name: rightSide.name, points: rightSide.points },
    };
  };

  const getScoreboardStandings = (week: CobblemonWeek) => {
    const champStandings = hubData?.championshipsByWeek?.[week.weekNumber]?.standings ?? [];
    if (champStandings.length > 0) {
      return champStandings.slice(0, 3).map((s) => ({
        id: s.profile_id,
        name: s.display_name || s.username,
        points: s.points,
      }));
    }

    const weekPlayers = (hubData?.players ?? [])
      .filter((p) => p.week_id === week.id)
      .sort((a, b) => b.points - a.points)
      .slice(0, 3);

    return weekPlayers.map((p) => {
      const prof = profiles.find((pr) => pr.id === p.profile_id);
      return {
        id: p.id,
        name: prof?.display_name ?? prof?.username ?? 'Treinador',
        points: p.points,
      };
    });
  };

  if (!hubData) {
    return (
      <main className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0d111d] p-8 text-center">
        <h1 className="pixel-heading text-2xl uppercase text-white">
          {loading ? 'Conectando à Copa...' : 'Copa indisponível'}
        </h1>
        <p role={loadError ? 'alert' : undefined} className="mt-3 font-mono text-sm text-slate-400">
          {loadError ?? 'Carregando semanas, jogadores e resultados do Supabase.'}
        </p>
        {loadError && (
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadHub();
            }}
            className="mt-5 rounded-xl bg-[#2bb8ff] px-4 py-2 font-mono text-xs font-bold uppercase text-[#04101f]"
          >
            Tentar novamente
          </button>
        )}
      </main>
    );
  }

  if (!hubData.configured) {
    return (
      <main className="mx-auto max-w-3xl rounded-2xl border border-amber-400/35 bg-amber-950/25 p-8 text-center">
        <h1 className="pixel-heading text-2xl uppercase text-amber-200">Supabase não configurado</h1>
        <p className="mt-3 font-mono text-sm text-amber-100/80">
          A Copa não exibirá semanas ou placares de demonstração. Configure as variáveis do Supabase e execute o schema e as migrations.
        </p>
        <Link href="/admin" className="mt-5 inline-block font-mono text-xs font-bold text-[#facc15] underline">
          Verificar painel
        </Link>
      </main>
    );
  }

  if (resolvedWeeks.length === 0 || !activeWeek || !activeLeague) {
    return (
      <main className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0d111d] p-8 text-center">
        <h1 className="pixel-heading text-2xl uppercase text-white">Liga ainda não configurada</h1>
        <p className="mt-3 font-mono text-sm text-slate-400">
          Não há uma semana ativa no banco. Execute o seed inicial ou ative uma semana pelo painel administrativo.
        </p>
        <Link href="/admin" className="mt-5 inline-block font-mono text-xs font-bold text-[#2bb8ff] underline">
          Abrir painel administrativo
        </Link>
      </main>
    );
  }

  return (
    <div className="space-y-12 pb-10">
      {/* ============================================================
          1. GAME HERO BANNER (Official Cobblemon 3Dzinhos + Arena)
         ============================================================ */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-[#4ade80]/30 bg-[#080d18] shadow-[0_24px_70px_rgba(0,0,0,0.72)]">
        <div className="absolute inset-0">
          <Image
            src="/images/cobblemon-arena-bg.jpg"
            alt="Estádio Cobblemon"
            fill
            priority
            className="object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050811] via-[#070b18]/85 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-transparent to-[#050811]/60" />
        </div>

        <div className="relative z-20 grid items-center gap-8 px-6 pb-12 pt-7 sm:px-10 sm:pb-14 sm:pt-9 lg:grid-cols-12 lg:gap-6">
          <div className="space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur-sm transition hover:border-white/35 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#4ade80]" />
                WTI Hub
              </Link>

              <span className="inline-flex items-center gap-2 rounded-lg border border-[#4ade80]/40 bg-[#4ade80]/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#4ade80]">
                <Image
                  src="/images/cobblemon/cobblemon-icon.png"
                  alt=""
                  width={16}
                  height={16}
                  className="h-4 w-4 [image-rendering:pixelated]"
                />
                Kanto · {hubData.serverState?.smp_started ? 'SMP AO VIVO' : 'AGUARDANDO INÍCIO'}
              </span>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
                COBBLEMON 1.21.1 // TORNEIO OFICIAL WTI
              </p>
              <h1 className="pixel-heading text-4xl uppercase leading-[0.94] text-white drop-shadow-[0_4px_0_rgba(14,165,233,0.5)] sm:text-6xl">
                COPA <span className="text-[#4ade80]">COBBLEMON</span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                Quatro semanas de liga evolutiva em Kanto. Acompanhe o chaveamento oficial,
                treine no Level Cap da semana e avance até a Master Ball League.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border-2 border-[#2bb8ff]/45 bg-[#091224]/90 p-3.5 shadow-lg">
                <Image
                  src={activeLeague.ballImg}
                  alt={activeLeague.name}
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_4px_10px_rgba(43,184,255,0.45)] [image-rendering:pixelated]"
                />
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
                    LIGA ATUAL · CAP {activeWeek.levelCap}
                  </span>
                  <strong className="block truncate font-pixel text-base uppercase text-white">
                    {activeLeague.name}
                  </strong>
                  {nextLeague && (
                    <span className="block truncate font-mono text-[10px] text-slate-400">
                      Próxima: {nextLeague.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border-2 border-white/15 bg-[#091224]/90 p-3.5 shadow-lg">
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#4ade80]">
                  <Clock3 className="h-3.5 w-3.5" />
                  TEMPO DA SEMANA 0{activeWeek.weekNumber}
                </span>
                <div className="mt-1.5">
                  <StageClock target={countdownTarget} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/cobblemon/${activeWeek.weekNumber}`}
                className="group inline-flex items-center gap-2.5 rounded-xl border-b-4 border-[#15803d] bg-[#4ade80] px-6 py-3 font-pixel text-sm font-bold uppercase tracking-wider text-[#05200e] shadow-[0_8px_24px_rgba(74,222,128,0.35)] transition-all hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
              >
                <Zap className="h-4 w-4 fill-current" />
                <span>Entrar na Semana 0{activeWeek.weekNumber}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-white/20 bg-black/50 px-5 py-3 font-pixel text-sm font-bold uppercase tracking-wider text-white transition hover:border-[#2bb8ff]/60 hover:bg-black/75"
              >
                <Swords className="h-4 w-4 text-[#2bb8ff]" />
                <span>Gerenciar Torneio</span>
              </Link>
            </div>
          </div>

          <div className="relative flex flex-col items-center justify-center lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#4ade80]/20 blur-[95px] sm:h-96 sm:w-96"
            />

            <div className="relative z-10 flex w-full max-w-[540px] items-center justify-center">
              <Image
                src="/images/cobblemon-squad.png"
                alt="Modelos 3D oficiais Cobblemon em blocos"
                width={960}
                height={640}
                priority
                className="h-auto w-full max-w-[430px] object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.9)]"
              />
            </div>

            <div className="relative z-20 mt-3 flex items-center justify-center rounded-xl border-2 border-white/15 bg-[#070a14]/90 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center gap-2">
                {LEAGUES.map((l) => {
                  const wk = resolvedWeeks.find((w) => w.weekNumber === l.weekNumber);
                  return (
                    <div
                      key={l.weekNumber}
                      title={`${l.name} · Cap ${l.cap}`}
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-lg border transition',
                        wk?.isActive
                          ? 'border-[#2bb8ff] bg-[#2bb8ff]/20 shadow-[0_0_12px_rgba(43,184,255,0.4)]'
                          : wk?.isFinished
                            ? 'border-[#facc15]/50 bg-[#facc15]/10'
                            : 'border-white/10 bg-black/50 opacity-45 grayscale'
                      )}
                    >
                      <Image
                        src={l.ballImg}
                        alt={l.name}
                        width={22}
                        height={22}
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="h-3 w-full"
          style={{
            background:
              'repeating-linear-gradient(90deg, #4ade80 0 24px, #22c55e 24px 48px, #2bb8ff 48px 72px, #0ea5e9 72px 96px)',
          }}
        />
      </section>

      {/* ============================================================
          2. LIVE BRACKET SUMMARY (When a championship is active in Supabase)
         ============================================================ */}
      {hubData?.championship?.event.status === 'registration' && (
        <section className="flex flex-wrap items-center justify-between gap-4 border border-[#2bb8ff]/25 bg-[#08111c] p-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
              Inscrições abertas · {hubData.championship.participants.length}/6
            </p>
            <h2 className="pixel-heading mt-1 text-xl uppercase text-white">
              {hubData.championship.event.title}
            </h2>
          </div>
          <Link
            href={`/cobblemon/${hubData.championship.event.week_number}`}
            className="rounded-xl bg-[#2bb8ff] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#04101f] transition hover:brightness-110"
          >
            Ver inscrição
          </Link>
        </section>
      )}
      {hubData?.championship && hubData.championship.event.status !== 'registration' && (
        <ChampionshipBracket
          eventTitle={hubData.championship.event.title}
          eventStatus={hubData.championship.event.status}
          matches={hubData.championship.matches}
          standings={hubData.championship.standings}
          profiles={profiles}
          participants={hubData.championship.participants}
          loot={hubData.championship.event.loot}
        />
      )}

      {/* ============================================================
          3. VERTICAL TOURNAMENT WEEKS (Minimalist Staggered Sprites)
         ============================================================ */}
      <section id="semanas-torneio" className="space-y-6" aria-labelledby="league-selector-heading">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#4ade80]">
              <Sparkles className="h-3.5 w-3.5" />
              A LIGA ESTÁ EVOLUINDO
            </p>
            <h2
              id="league-selector-heading"
              className="pixel-heading text-3xl uppercase text-white sm:text-4xl"
            >
              Semanas do Campeonato
            </h2>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showUserTeams}
            onClick={() => setShowUserTeams((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-2.5 self-start rounded-xl border-2 px-4 py-2.5 font-pixel text-xs font-bold uppercase tracking-wider transition-all lg:self-auto',
              showUserTeams
                ? 'border-[#2bb8ff] bg-[#2bb8ff]/15 text-white shadow-[0_0_20px_rgba(43,184,255,0.28)]'
                : 'border-white/15 bg-[#0d111d] text-slate-200 hover:border-white/35 hover:text-white'
            )}
          >
            <Users className={cn('h-4 w-4', showUserTeams ? 'text-[#2bb8ff]' : 'text-slate-400')} />
            <span>Exibir times de usuários</span>
            <span
              className={cn(
                'ml-1 inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors',
                showUserTeams ? 'bg-[#2bb8ff]' : 'bg-white/15'
              )}
            >
              <span
                className={cn(
                  'h-4 w-4 rounded-full bg-white shadow transition-transform',
                  showUserTeams ? 'translate-x-4' : 'translate-x-0'
                )}
              />
            </span>
          </button>
        </div>

        {/* User Team vs Rival Selector Bar */}
        {showUserTeams && (
          <div className="grid gap-3 rounded-2xl border-2 border-[#2bb8ff]/40 bg-[#0a1224] p-4 sm:grid-cols-2 lg:flex lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 font-pixel text-xs uppercase tracking-wider text-[#7dd3fc]">
              <Swords className="h-4 w-4 shrink-0" />
              <span>Selecionar Times do Servidor</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-center lg:gap-4">
              <label className="flex items-center gap-2 text-xs">
                <span className="shrink-0 font-mono font-bold uppercase text-[#4ade80]">
                  Esquerda:
                </span>
                <select
                  value={leftProfileId}
                  onChange={(e) => setLeftProfileId(e.target.value)}
                  className="w-full rounded-lg border border-white/20 bg-[#060913] px-3 py-2 font-mono text-xs font-bold text-white focus:border-[#2bb8ff] focus:outline-none"
                >
                  <option value="my-team">Seu Time</option>
                  {profiles.map((profile) => (
                    <option key={`left-${profile.id}`} value={profile.id}>
                      {profile.display_name} (@{profile.username})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs">
                <span className="shrink-0 font-mono font-bold uppercase text-[#fb923c]">
                  Direita (Rival):
                </span>
                <select
                  value={rightProfileId}
                  onChange={(e) => setRightProfileId(e.target.value)}
                  className="w-full rounded-lg border border-white/20 bg-[#060913] px-3 py-2 font-mono text-xs font-bold text-white focus:border-[#ff6b2b] focus:outline-none"
                >
                  {profiles.length === 0 && <option value="">Sem jogadores no Supabase</option>}
                  {profiles.map((profile) => (
                    <option key={`right-${profile.id}`} value={profile.id}>
                      {profile.display_name} (@{profile.username})
                    </option>
                  ))}
                  <option value="my-team">Seu Time</option>
                </select>
              </label>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-7">
          {LEAGUES.map((league) => {
            const week = resolvedWeeks.find((item) => item.weekNumber === league.weekNumber);
            if (!week) return null;

            const matchup = resolveMatchup(week);
            const scoreboard = getScoreboardStandings(week);

            return (
              <WeekStageCard
                key={league.weekNumber}
                league={league}
                week={week}
                matchup={matchup}
                scoreboard={scoreboard}
                showUserTeams={showUserTeams}
                isNext={league.weekNumber === activeWeek.weekNumber + 1}
              />
            );
          })}
        </div>
      </section>

    </div>
  );
}

/* ============================================================
   WEEK STAGE CARD — TRUE BLACK LOCKED + STAGGERED SPRITES ONLY
   ============================================================ */
const LEAGUE_THEMES: Record<
  LeagueStyle,
  {
    borderFrame: string;
    overlayBg: string;
    capColor: string;
    barFill: string;
    ctaClass: string;
    particleClass: string;
    hoverGlow: string;
  }
> = {
  pokeball: {
    borderFrame: 'border-[#ef4444]/65 hover:border-[#f87171]',
    overlayBg: 'from-[#07140b]/85 via-[#07110d]/35 to-[#160b0e]/85',
    capColor: 'text-[#4ade80]',
    barFill: 'bg-gradient-to-r from-[#4ade80] to-[#ef4444]',
    ctaClass: 'border-b-2 border-[#991b1b] bg-[#ef4444] text-white hover:brightness-110',
    particleClass: 'bg-[#bef264]',
    hoverGlow: 'hover:drop-shadow-[0_0_14px_rgba(74,222,128,0.8)]',
  },
  greatball: {
    borderFrame: 'border-[#2bb8ff]/80 league-electric-border hover:border-[#7dd3fc]',
    overlayBg: 'from-[#040d1d]/85 via-[#071936]/30 to-[#040d1d]/85',
    capColor: 'text-[#38bdf8]',
    barFill: 'bg-gradient-to-r from-[#0ea5e9] to-[#7dd3fc]',
    ctaClass: 'border-b-2 border-[#0369a1] bg-[#2bb8ff] text-[#04101f] hover:brightness-110',
    particleClass: 'stage-particle--electric',
    hoverGlow: 'hover:drop-shadow-[0_0_16px_rgba(43,184,255,0.9)]',
  },
  ultraball: {
    borderFrame: 'border-[#facc15]/75 league-ultra-border hover:border-[#fde047]',
    overlayBg: 'from-[#101009]/88 via-[#11100a]/35 to-[#0b0b10]/90',
    capColor: 'text-[#facc15]',
    barFill: 'bg-gradient-to-r from-[#a16207] via-[#facc15] to-[#f8fafc]',
    ctaClass: 'border-b-2 border-[#a16207] bg-[#facc15] text-[#11110b] hover:brightness-110',
    particleClass: 'stage-particle--ultra',
    hoverGlow: 'hover:drop-shadow-[0_0_16px_rgba(250,204,21,0.8)]',
  },
  masterball: {
    borderFrame: 'border-[#facc15]/80 league-master-border hover:border-[#fde047]',
    overlayBg: 'from-[#07040f]/88 via-[#120724]/40 to-[#07040f]/88',
    capColor: 'text-[#c084fc]',
    barFill: 'bg-gradient-to-r from-[#a855f7] via-[#ec4899] to-[#facc15]',
    ctaClass: 'border-b-2 border-[#7e22ce] bg-gradient-to-r from-[#a855f7] to-[#facc15] text-[#090510]',
    particleClass: 'stage-particle--master',
    hoverGlow: 'hover:drop-shadow-[0_0_18px_rgba(192,132,252,0.95)]',
  },
};

function WeekStageCard({
  league,
  week,
  matchup,
  scoreboard,
  showUserTeams,
  isNext,
}: {
  league: LeagueConfig;
  week: CobblemonWeek;
  matchup: {
    left: PokemonTeamMember[];
    right: PokemonTeamMember[];
    leftScore?: { name: string; points: number };
    rightScore?: { name: string; points: number };
  };
  scoreboard: Array<{ id: string; name: string; points: number }>;
  showUserTeams: boolean;
  isNext: boolean;
}) {
  const theme = LEAGUE_THEMES[league.style];
  const isMaster = league.style === 'masterball';
  const isElectric = league.style === 'greatball';
  const isUltra = league.style === 'ultraball';
  const capPercent = Math.round((week.levelCap / 70) * 100);

  const cardContent = (
    <div className="relative pt-3">
      {isMaster && <MegaTyranitarHornsTop />}

      {/* Subtle white rim-light bleeding from behind the border on locked weeks */}
      {week.isLocked && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 top-2 rounded-[22px] bg-white/20 blur-xl opacity-85"
        />
      )}

      <article
        className={cn(
          'group relative overflow-hidden rounded-2xl border-2 bg-[#060609] transition-all duration-300',
          theme.borderFrame,
          week.isLocked && 'league-locked-glow',
          !week.isLocked && 'hover:-translate-y-1 hover:shadow-[0_22px_54px_rgba(0,0,0,0.75)]'
        )}
      >
        {/* Unique Battleground + Borders ONLY rendered visibly when unlocked; locked uses solid #060609 cover */}
        {!week.isLocked && (
          <>
            <div className="pointer-events-none absolute inset-0">
              <Image
                src={league.bgImg}
                alt={league.name}
                fill
                className="object-cover object-center opacity-80 transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className={cn('absolute inset-0 bg-gradient-to-r', theme.overlayBg)} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/65" />
            </div>

            {league.style === 'pokeball' && <PokeBallBorderDecor />}
            {isElectric && <GreatBallLightningFrame />}
            {isUltra && <UltraBallFrame />}
            {isMaster && <MasterMegaScalesFrame />}

            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {Array.from({ length: week.weekNumber * 4 + 3 }, (_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'stage-particle',
                    theme.particleClass,
                    league.style === 'pokeball' && 'h-1.5 w-1.5 rounded-xs opacity-65'
                  )}
                  style={{
                    left: `${5 + ((idx * 17) % 90)}%`,
                    top: `${10 + ((idx * 27) % 78)}%`,
                    animationDelay: `${(idx % 6) * -0.55}s`,
                  }}
                />
              ))}
            </div>

            {week.isActive && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 z-20 w-1.5 bg-gradient-to-b from-[#0ea5e9] via-[#7dd3fc] to-[#0ea5e9] shadow-[0_0_20px_#2bb8ff]"
              />
            )}

            <div className="relative z-10 space-y-5 p-5 sm:p-6">
              {/* 1. GAME SCOREBOARD HUD */}
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/15 bg-[#060912]/80 p-4 backdrop-blur-md lg:flex-row lg:items-center">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-white/20 bg-black/60 p-1.5 shadow-inner sm:h-16 sm:w-16">
                    <Image
                      src={league.ballImg}
                      alt={league.name}
                      width={52}
                      height={52}
                      className="h-12 w-12 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)] [image-rendering:pixelated]"
                    />
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                        SEMANA 0{league.weekNumber}
                      </span>
                      <StageStatus week={week} isNext={isNext} isMaster={isMaster} />
                    </div>

                    <h3 className="pixel-heading text-2xl uppercase leading-none text-white sm:text-3xl">
                      {league.name}
                    </h3>

                    <div className="flex items-center gap-2.5 pt-0.5">
                      <span className={cn('font-mono text-[11px] font-black uppercase', theme.capColor)}>
                        LV.CAP {week.levelCap}
                      </span>
                      <div className="h-2.5 w-32 overflow-hidden rounded-sm border border-white/25 bg-black/80 p-[1px] sm:w-44">
                        <div
                          className={cn('game-seg-bar h-full transition-all', theme.barFill)}
                          style={{ width: `${capPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scoreboard + Action Button */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {((showUserTeams && matchup.leftScore && matchup.rightScore) || scoreboard.length > 0) && (
                    <div className="rounded-xl border border-white/15 bg-black/65 px-3.5 py-2.5">
                      <div className="mb-1 flex items-center justify-between gap-4 border-b border-white/10 pb-1">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                          {showUserTeams ? 'PLACAR DO CONFRONTO' : 'PLACAR DA SEMANA'}
                        </span>
                        <Trophy className="h-3 w-3 text-[#facc15]" />
                      </div>

                      {showUserTeams && matchup.leftScore && matchup.rightScore ? (
                        <div className="flex items-center gap-4 font-mono text-xs">
                          <div>
                            <span className="block text-[10px] text-[#4ade80]">{matchup.leftScore.name}</span>
                            <strong className="text-white">{matchup.leftScore.points} PTS</strong>
                          </div>
                          <span className="text-slate-600">|</span>
                          <div>
                            <span className="block text-[10px] text-[#fb923c]">{matchup.rightScore.name}</span>
                            <strong className="text-white">{matchup.rightScore.points} PTS</strong>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          {scoreboard.map((p, idx) => (
                            <div
                              key={p.id}
                              className="flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[11px]"
                            >
                              <span
                                className={cn(
                                  'font-black',
                                  idx === 0
                                    ? 'text-[#facc15]'
                                    : idx === 1
                                      ? 'text-slate-200'
                                      : 'text-[#fb923c]'
                                )}
                              >
                                #{idx + 1}
                              </span>
                              <span className="font-bold text-white">{p.name}</span>
                              <span className="text-[#4ade80]">{p.points}p</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 font-pixel text-xs font-bold uppercase tracking-wider transition-all',
                      theme.ctaClass
                    )}
                  >
                    <span>{week.isActive ? 'Entrar na Liga' : 'Ver Liga'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>

              {/* 2. ULTRA-MINIMALIST STAGGERED SPRITES-ONLY BATTLE FORMATION */}
              <div
                className={cn(
                  'flex flex-col items-center justify-between gap-4 px-2 py-3 sm:flex-row sm:items-end sm:px-6',
                  showUserTeams ? 'min-h-[120px]' : 'min-h-[180px] sm:min-h-[210px]'
                )}
              >
                <StaggeredSpriteLineup
                  pokemon={matchup.left}
                  side="left"
                  hoverGlow={theme.hoverGlow}
                  featured={!showUserTeams}
                />

                <StaggeredSpriteLineup
                  pokemon={matchup.right}
                  side="right"
                  hoverGlow={theme.hoverGlow}
                  featured={!showUserTeams}
                />
              </div>
            </div>
          </>
        )}

        {/* ======================================================
            TRUE SOLID OFF-BLACK LOCKED STATE (NO BLUR TRANSPARENCY)
           ====================================================== */}
        {week.isLocked && (
          <div className="relative flex min-h-[210px] flex-col items-center justify-center overflow-hidden bg-[#060609] px-6 py-10 text-center">
            {isMaster && <MasterMegaScalesFrame />}
            {isUltra && <UltraBallFrame />}
            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/40 bg-[#0b0b10] text-white shadow-[0_0_28px_rgba(255,255,255,0.28)]">
              <Lock className="h-7 w-7 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
            </div>
            <p className="relative z-10 mt-3.5 font-pixel text-base uppercase tracking-[0.18em] text-white">
              SEMANA 0{league.weekNumber} · {league.name}
            </p>
            <p className="relative z-10 mt-1 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              {isNext ? 'Bloqueada · Desbloqueia na próxima etapa' : 'Bloqueada · Grande Final'}
            </p>
          </div>
        )}
      </article>
    </div>
  );

  if (week.isLocked) {
    return (
      <div
        role="group"
        aria-label={`${league.name}, semana bloqueada`}
        className="cursor-not-allowed"
      >
        {cardContent}
      </div>
    );
  }

  return (
    <Link
      href={`/cobblemon/${week.weekNumber}`}
      aria-label={`Abrir ${league.name}`}
      className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2bb8ff]"
    >
      {cardContent}
    </Link>
  );
}

/* ============================================================
   STAGGERED SPRITES-ONLY FORMATION (NO TEXT, NO NAMES, NO VS)
   ============================================================ */
function StaggeredSpriteLineup({
  pokemon,
  side,
  hoverGlow,
  featured,
}: {
  pokemon: PokemonTeamMember[];
  side: 'left' | 'right';
  hoverGlow: string;
  featured: boolean;
}) {
  if (pokemon.length === 0) {
    return <div className="h-24 w-32" aria-hidden="true" />;
  }

  return (
    <div
      className={cn(
        'flex items-end',
        featured ? 'w-full sm:w-auto' : '-space-x-4 sm:-space-x-5',
        side === 'left' ? 'justify-start' : 'justify-end'
      )}
    >
      {pokemon.slice(0, 6).map((mon, idx) => (
        <div
          key={`${side}-${mon.species}-${idx}`}
          className={cn(
            'relative shrink-0 transition-transform duration-200 hover:z-30 hover:-translate-y-2 hover:scale-110',
            featured ? 'h-36 w-36 sm:h-48 sm:w-48' : 'h-20 w-20 sm:h-28 sm:w-28',
            idx % 2 === 1 ? '-translate-y-3 z-10' : 'translate-y-0 z-20',
            hoverGlow
          )}
        >
          {/* Ground shadow on battlefield floor */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 bottom-1 h-2.5 rounded-full bg-black/75 blur-[3px]"
          />
          <BattleSprite
            pokemon={mon}
            facing="front"
            mirror={side === 'left'}
            animated
            className="h-full w-full"
          />
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   UNIQUE LEAGUE BORDER DECORATIONS + MEGA TYRANITAR HORNS
   ============================================================ */
function PokeBallBorderDecor() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#ef4444] via-white/80 to-[#ef4444]" />
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#4ade80]/60 via-white/40 to-[#4ade80]/60" />
    </div>
  );
}

function GreatBallLightningFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0ea5e9] via-[#e0f2fe] to-[#0ea5e9]" />
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#0ea5e9] via-[#7dd3fc] to-[#0ea5e9]" />
      <svg
        viewBox="0 0 64 64"
        className="absolute left-1 top-1 h-12 w-12 text-[#7dd3fc]/60 drop-shadow-[0_0_8px_#2bb8ff]"
        fill="currentColor"
      >
        <path d="M18 4L6 28H17L11 54L36 22H23L31 4H18Z" />
      </svg>
      <svg
        viewBox="0 0 64 64"
        className="absolute right-1 top-1 h-12 w-12 -scale-x-100 text-[#7dd3fc]/60 drop-shadow-[0_0_8px_#2bb8ff]"
        fill="currentColor"
      >
        <path d="M18 4L6 28H17L11 54L36 22H23L31 4H18Z" />
      </svg>
    </div>
  );
}

function UltraBallFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#11110b] via-[#facc15] to-[#11110b]" />
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#facc15] via-[#11110b] to-[#facc15]" />
      <div className="absolute left-0 top-0 h-9 w-9 border-l-4 border-t-4 border-[#facc15]" />
      <div className="absolute right-0 top-0 h-9 w-9 border-r-4 border-t-4 border-[#facc15]" />
      <div className="absolute bottom-0 left-0 h-9 w-9 border-b-4 border-l-4 border-[#facc15]" />
      <div className="absolute bottom-0 right-0 h-9 w-9 border-b-4 border-r-4 border-[#facc15]" />
    </div>
  );
}

function MegaTyranitarHornsTop() {
  return (
    <div
      aria-hidden="true"
      className="master-mega-pulse pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-4"
    >
      <svg viewBox="0 0 140 44" className="h-9 w-28 sm:h-11 sm:w-36" fill="none">
        <path
          d="M6 42 L2 12 L24 22 L44 4 L58 24 L82 14 L92 34 L132 38 L6 42 Z"
          fill="#1b122e"
          stroke="#facc15"
          strokeWidth="2.5"
        />
        <path d="M20 34 L38 14 L50 30" stroke="#c084fc" strokeWidth="2.5" />
      </svg>

      <svg viewBox="0 0 72 34" className="h-7 w-16" fill="none">
        <path
          d="M36 2 L54 16 L36 30 L18 16 Z"
          fill="#ef4444"
          stroke="#facc15"
          strokeWidth="2.5"
        />
        <path d="M2 16 H18 M54 16 H70" stroke="#c084fc" strokeWidth="2.5" />
      </svg>

      <svg viewBox="0 0 140 44" className="h-9 w-28 -scale-x-100 sm:h-11 sm:w-36" fill="none">
        <path
          d="M6 42 L2 12 L24 22 L44 4 L58 24 L82 14 L92 34 L132 38 L6 42 Z"
          fill="#1b122e"
          stroke="#facc15"
          strokeWidth="2.5"
        />
        <path d="M20 34 L38 14 L50 30" stroke="#c084fc" strokeWidth="2.5" />
      </svg>
    </div>
  );
}

function MasterMegaScalesFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="master-scales-bg absolute inset-0 opacity-60" />
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#a855f7] via-[#facc15] to-[#a855f7]" />
      <div className="absolute inset-x-0 bottom-0 h-[4px] bg-gradient-to-r from-[#facc15] via-[#c084fc] to-[#facc15]" />
      <div className="absolute inset-y-6 left-0 w-[3px] bg-gradient-to-b from-[#facc15] via-[#a855f7] to-[#facc15]" />
      <div className="absolute inset-y-6 right-0 w-[3px] bg-gradient-to-b from-[#facc15] via-[#a855f7] to-[#facc15]" />
    </div>
  );
}

function StageStatus({
  week,
  isNext,
  isMaster,
}: {
  week: CobblemonWeek;
  isNext: boolean;
  isMaster: boolean;
}) {
  if (week.isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4ade80]/55 bg-[#4ade80]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#4ade80]">
        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#4ade80]" />
        AO VIVO
      </span>
    );
  }
  if (week.isFinished) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#facc15]/50 bg-[#facc15]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#fde047]">
        <Check className="h-3 w-3" />
        CONCLUÍDA
      </span>
    );
  }
  if (isMaster) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#facc15]/50 bg-[#a855f7]/30 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#fde047]">
        <Crown className="h-3 w-3" />
        GRANDE FINAL
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-200">
      <Lock className="h-3 w-3" />
      {isNext ? 'PRÓXIMA SEMANA' : 'BLOQUEADA'}
    </span>
  );
}

function StageClock({ target }: { target: number | null }) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (target === null) {
      setRemaining(null);
      return;
    }
    const update = () => setRemaining(Math.max(0, target - Date.now()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [target]);

  if (remaining === null) {
    return (
      <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-400">
        Prazo não definido
      </p>
    );
  }

  const seconds = Math.floor(remaining / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const units = [
    { val: days, label: 'D' },
    { val: hours, label: 'H' },
    { val: minutes, label: 'M' },
    { val: secs, label: 'S' },
  ];

  return (
    <div
      className="flex items-center gap-1.5 font-mono tabular-nums"
      role="timer"
      aria-label="Tempo restante na semana atual"
    >
      {units.map((u, idx) => (
        <div key={u.label} className="flex items-center gap-1.5">
          <span className="rounded-md border border-white/15 bg-[#05070e] px-2 py-1 text-base font-bold text-white">
            {String(u.val).padStart(2, '0')}
            <small className="ml-0.5 text-[10px] text-[#4ade80]">{u.label}</small>
          </span>
          {idx < units.length - 1 && <span className="text-slate-600">:</span>}
        </div>
      ))}
    </div>
  );
}
