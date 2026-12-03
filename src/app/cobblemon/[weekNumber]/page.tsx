'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, Swords } from 'lucide-react';
import {
  CobblemonPlayer,
  CobblemonResult,
  CobblemonWeek,
  PokemonTeamMember,
} from '@/domain/entities/cobblemon';
import { Profile } from '@/domain/entities/profile';
import { readWeekTeam, saveWeekTeam } from '@/infrastructure/local/week-team-storage';
import { isSupabaseConfigured, supabaseClient } from '@/infrastructure/supabase/client';
import { RegulationHeroBanner } from '@/components/cobblemon/regulation-hero-banner';
import { CleanRules } from '@/components/cobblemon/clean-rules';
import { CleanRoster } from '@/components/cobblemon/clean-roster';
import { TeamBuilderModal } from '@/components/cobblemon/team-builder-modal';
import {
  ChampionshipBracket,
  type BracketParticipant,
  type BracketMatch,
  type BracketProfile,
  type BracketStanding,
  type ChampionshipLoot,
} from '@/components/cobblemon/championship-bracket';

interface WeekHubPayload {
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
    badges: string[];
    team: PokemonTeamMember[];
    placement: number | null;
    created_at: string;
    updated_at: string;
  }>;
  liveTeams: Array<{
    profile_id: string;
    team: PokemonTeamMember[];
  }>;
  results: Array<{
    id: string;
    week_id: string;
    player_id: string;
    position: number;
    points_earned: number;
    notes: string | null;
    created_at: string;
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
}

export default function RegulationPage() {
  const params = useParams();
  const router = useRouter();
  const weekNumber = Number(params.weekNumber);

  const [hub, setHub] = useState<WeekHubPayload | null>(null);
  const [hubLoading, setHubLoading] = useState(true);
  const [hubError, setHubError] = useState<string | null>(null);
  const [userTeam, setUserTeam] = useState<PokemonTeamMember[]>([]);
  const [isPlannerOpen, setIsPlannerOpen] = useState(false);
  const [teamSaveError, setTeamSaveError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: 'user' | 'admin' } | null>(null);
  const [registrationBusy, setRegistrationBusy] = useState(false);
  const [registrationError, setRegistrationError] = useState('');

  const loadWeekData = useCallback(async () => {
    try {
      const res = await fetch(`/api/cobblemon/hub?week=${weekNumber}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('week_data_unavailable');
      const data = (await res.json()) as WeekHubPayload;
      setHub(data);
      setHubError(null);
    } catch {
      setHubError('Não foi possível carregar os dados desta liga. Tente novamente.');
    } finally {
      setHubLoading(false);
    }
  }, [weekNumber]);

  useEffect(() => {
    loadWeekData();
  }, [loadWeekData]);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (response) => {
        const session = await response.json();
        setCurrentUser(session.user ?? null);
      })
      .catch(() => setCurrentUser(null));
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !hub?.configured) return;

    const channel = supabaseClient
      .channel(`week-detail-${weekNumber}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'championship_matches' }, () => loadWeekData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'championship_participants' }, () => loadWeekData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cobblemon_weeks' }, () => loadWeekData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'minecraft_live_teams' }, () => loadWeekData())
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [hub?.configured, loadWeekData, weekNumber]);

  const weeks: CobblemonWeek[] =
    hub?.configured
      ? hub.weeks.map(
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

  const week = weeks.find((entry) => entry.weekNumber === weekNumber);

  useEffect(() => {
    if (week?.isLocked) router.replace('/cobblemon');
  }, [router, week?.isLocked]);

  useEffect(() => {
    const liveTeam = currentUser
      ? hub?.liveTeams.find((entry) => entry.profile_id === currentUser.id)?.team
      : undefined;
    const saved = readWeekTeam(weekNumber);
    if (liveTeam) {
      setUserTeam(liveTeam);
    } else if (saved) {
      setUserTeam(saved);
    } else {
      setUserTeam([]);
    }
  }, [currentUser, hub?.liveTeams, weekNumber]);

  const handleSaveTeam = async (team: PokemonTeamMember[]) => {
    setUserTeam(team);
    const savedLocally = saveWeekTeam(weekNumber, team);
    if (!savedLocally) {
      setTeamSaveError('Não foi possível guardar o time neste navegador.');
      return;
    }

    if (!isSupabaseConfigured) {
      setTeamSaveError(null);
      return;
    }

    try {
      const response = await fetch('/api/cobblemon/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekNumber, team }),
      });
      if (response.status === 401) {
        setTeamSaveError('Entre na sua conta para sincronizar o time com a Copa.');
        return;
      }
      if (!response.ok) {
        const result = await response.json();
        setTeamSaveError(result.message ?? 'Não foi possível sincronizar o time com a Copa.');
        return;
      }
      setTeamSaveError(null);
      await loadWeekData();
    } catch {
      setTeamSaveError('Não foi possível conectar para sincronizar o time.');
    }
  };

  const registerForChampionship = async (eventId: string) => {
    setRegistrationBusy(true);
    setRegistrationError('');
    try {
      const response = await fetch('/api/championship/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setRegistrationError(result.message ?? 'Não foi possível concluir a inscrição.');
        return;
      }
      await loadWeekData();
    } catch {
      setRegistrationError('Não foi possível conectar para concluir a inscrição.');
    } finally {
      setRegistrationBusy(false);
    }
  };

  if (!hub) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0d111d] p-8 text-center">
        <h1 className="pixel-heading text-2xl uppercase text-white">
          {hubLoading ? 'Conectando à liga...' : 'Liga indisponível'}
        </h1>
        <p role={hubError ? 'alert' : undefined} className="mt-3 font-mono text-sm text-slate-400">
          {hubError ?? 'Carregando regras, equipes e resultados reais.'}
        </p>
        {hubError && (
          <button
            type="button"
            onClick={() => {
              setHubLoading(true);
              loadWeekData();
            }}
            className="mt-5 rounded-xl bg-[#2bb8ff] px-4 py-2 font-mono text-xs font-bold uppercase text-[#04101f]"
          >
            Tentar novamente
          </button>
        )}
      </div>
    );
  }

  if (!hub.configured) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-amber-400/35 bg-amber-950/25 p-8 text-center">
        <h1 className="pixel-heading text-2xl uppercase text-amber-200">Supabase não configurado</h1>
        <p className="mt-3 font-mono text-sm text-amber-100/80">
          Esta página não carregará semanas ou equipes de demonstração. Configure o banco e execute as migrations e o seed.
        </p>
        <Link href="/cobblemon" className="mt-5 inline-block font-mono text-xs font-bold text-[#2bb8ff] underline">
          Voltar à Copa
        </Link>
      </div>
    );
  }

  if (hub.weeks.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0d111d] p-8 text-center">
        <h1 className="pixel-heading text-2xl uppercase text-white">Semanas não cadastradas</h1>
        <p className="mt-3 font-mono text-sm text-slate-400">Execute `supabase/seed.sql` para criar as ligas iniciais.</p>
      </div>
    );
  }

  if (!week) {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-2xl border border-white/10 bg-[#0d111d] p-8 text-sm text-slate-400">
        Semana não encontrada.{' '}
        <Link href="/cobblemon" className="ml-2 font-bold text-[#2bb8ff] hover:underline">
          Voltar às ligas
        </Link>
      </div>
    );
  }

  if (week.isLocked) return null;

  const profiles = hub?.profiles ?? [];
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const liveTeamMap = new Map((hub?.liveTeams ?? []).map((t) => [t.profile_id, t.team]));

  // Build CobblemonPlayer list from Supabase cobblemon_players + liveTeams
  const playersForWeek: CobblemonPlayer[] = (hub?.players ?? [])
    .filter((p) => p.week_id === week.id)
    .map((p) => {
      const prof = profileMap.get(p.profile_id);
      return new CobblemonPlayer({
        id: p.id,
        profileId: p.profile_id,
        weekId: p.week_id,
        points: p.points,
        badges: p.badges ?? [],
        team: p.team?.length ? p.team : liveTeamMap.get(p.profile_id) ?? [],
        placement: p.placement,
        profile: prof
          ? new Profile({
              id: prof.id,
              username: prof.username,
              displayName: prof.display_name,
              role: 'user',
              createdAt: new Date(),
              updatedAt: new Date(),
            })
          : undefined,
        createdAt: new Date(p.created_at),
        updatedAt: new Date(p.updated_at),
      });
    });

  const resolvedPlayers = playersForWeek;

  const playerById = new Map(resolvedPlayers.map((p) => [p.id, p]));
  const resultsForWeek: CobblemonResult[] = (hub?.results ?? [])
    .filter((r) => r.week_id === week.id)
    .map(
      (r) =>
        new CobblemonResult({
          id: r.id,
          weekId: r.week_id,
          playerId: r.player_id,
          position: r.position,
          pointsEarned: r.points_earned,
          notes: r.notes,
          player: playerById.get(r.player_id),
          createdAt: new Date(r.created_at),
        })
    );

  const previousWeek = weeks.find((entry) => entry.weekNumber === weekNumber - 1);
  const nextWeek = weeks.find((entry) => entry.weekNumber === weekNumber + 1);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link
            href="/cobblemon"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d111d] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-300 transition hover:border-[#2bb8ff]/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#2bb8ff]" />
            Todas as ligas
          </Link>

          <div className="flex items-center gap-1.5">
            {previousWeek?.isAccessible && (
              <Link
                href={`/cobblemon/${previousWeek.weekNumber}`}
                className="rounded-xl border border-white/10 bg-[#0d111d] p-2 text-slate-300 transition hover:border-[#2bb8ff]/50 hover:text-white"
                aria-label={`Semana anterior: ${previousWeek.title}`}
              >
                <ChevronLeft className="h-4 w-4" />
              </Link>
            )}
            {nextWeek?.isAccessible && (
              <Link
                href={`/cobblemon/${nextWeek.weekNumber}`}
                className="rounded-xl border border-white/10 bg-[#0d111d] p-2 text-slate-300 transition hover:border-[#2bb8ff]/50 hover:text-white"
                aria-label={`Próxima semana: ${nextWeek.title}`}
              >
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsPlannerOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#2bb8ff] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#04101f] shadow-[0_6px_20px_rgba(43,184,255,0.3)] transition hover:-translate-y-0.5 hover:brightness-110"
        >
          <Swords className="h-4 w-4" />
          {userTeam.length === 0 ? 'Montar meu time' : `Editar meu time · ${userTeam.length}/6`}
        </button>
      </div>

      <RegulationHeroBanner currentWeek={week} userTeam={userTeam} />

      {teamSaveError && (
        <p
          role="alert"
          className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-4 py-2.5 text-sm font-semibold text-[#fca5a5]"
        >
          {teamSaveError}
        </p>
      )}

      {hub?.championship
        && hub.championship.event.week_number === weekNumber
        && hub.championship.event.status === 'registration' && (
        <section className="space-y-4 rounded-2xl border border-[#2bb8ff]/25 bg-[#08111c] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
                Inscrições abertas
              </p>
              <h2 className="pixel-heading mt-1 text-xl uppercase text-white">
                {hub.championship.event.title}
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-slate-300">
              {hub.championship.participants.length}/6 treinadores
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {hub.championship.participants.map((participant) => {
              const profile = hub.profiles.find((entry) => entry.id === participant.profile_id);
              return (
                <span
                  key={participant.profile_id}
                  className="rounded-lg border border-white/10 bg-[#0d111d] px-3 py-1.5 font-mono text-xs text-white"
                >
                  {profile?.display_name ?? profile?.username ?? 'Treinador'}
                </span>
              );
            })}
          </div>
          {currentUser ? (
            <button
              type="button"
              disabled={
                registrationBusy
                || hub.championship.participants.some((participant) => participant.profile_id === currentUser.id)
                || hub.championship.participants.length >= 6
              }
              onClick={() => registerForChampionship(hub.championship!.event.id)}
              className="rounded-xl bg-[#2bb8ff] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#04101f] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {hub.championship.participants.some((participant) => participant.profile_id === currentUser.id)
                ? 'Você está inscrito'
                : registrationBusy
                  ? 'Inscrevendo...'
                  : hub.championship.participants.length >= 6
                    ? 'Vagas preenchidas'
                    : 'Inscrever-me'}
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex rounded-xl bg-[#2bb8ff] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#04101f] transition hover:brightness-110"
            >
              Entrar para se inscrever
            </Link>
          )}
          {registrationError && (
            <p role="alert" className="font-mono text-xs text-rose-300">{registrationError}</p>
          )}
        </section>
      )}

      {hub?.championship
        && hub.championship.event.week_number === weekNumber
        && hub.championship.event.status !== 'registration' && (
        <ChampionshipBracket
          eventTitle={hub.championship.event.title}
          eventStatus={hub.championship.event.status}
          matches={hub.championship.matches}
          standings={hub.championship.standings}
          profiles={profiles}
          participants={hub.championship.participants}
          loot={hub.championship.event.loot}
        />
      )}

      <CleanRules rules={week.rules} allowedThings={week.allowedThings} />

      <CleanRoster
        players={resolvedPlayers}
        results={resultsForWeek}
        isFinished={week.isFinished}
        levelCap={week.levelCap}
      />

      <TeamBuilderModal
        isOpen={isPlannerOpen}
        onClose={() => setIsPlannerOpen(false)}
        levelCap={week.levelCap}
        initialTeam={userTeam}
        onSaveTeam={handleSaveTeam}
      />
    </div>
  );
}
