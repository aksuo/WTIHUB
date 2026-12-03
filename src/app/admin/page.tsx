'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Lock,
  Play,
  RefreshCw,
  Shield,
  Swords,
  Trophy,
  Unlock,
} from 'lucide-react';
import type {
  BracketMatch,
  BracketParticipant,
  BracketProfile,
  BracketStanding,
} from '@/components/cobblemon/championship-bracket';
import { TrainerAvatar } from '@/components/layout/trainer-avatar';
import { cn } from '@/lib/utils';
import { isSupabaseConfigured, supabaseClient } from '@/infrastructure/supabase/client';

interface AdminHubData {
  configured: boolean;
  smps: Array<{
    id: string;
    slug: string;
    name: string;
    status: 'open' | 'locked' | 'coming_soon';
    display_order: number;
  }>;
  weeks: Array<{
    id: string;
    week_number: number;
    title: string;
    level_cap: number;
    status: 'active' | 'locked' | 'finished';
    timer_started_at: string | null;
    timer_ends_at: string | null;
  }>;
  profiles: BracketProfile[];
  championship: {
    event: {
      id: string;
      week_number: number;
      title: string;
      level_cap: number;
      status: string;
    };
    participants: BracketParticipant[];
    matches: BracketMatch[];
    standings: BracketStanding[];
  } | null;
}

const WEEK_BALLS: Record<number, string> = {
  1: '/images/balls/poke-ball.png',
  2: '/images/balls/great-ball.png',
  3: '/images/balls/ultra-ball.png',
  4: '/images/balls/master-ball.png',
};

function toLocalDateTimeValue(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = useState<AdminHubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [selectedWeekToStart, setSelectedWeekToStart] = useState<number>(1);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [timerEndInput, setTimerEndInput] = useState('');
  const [resultMethods, setResultMethods] = useState<Record<string, 'battle' | 'forfeit' | 'admin_decision'>>({});

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (response) => {
        const session = await response.json();
        if (!active) return;
        if (!session.configured) {
          setAuthChecked(true);
          return;
        }
        if (!session.user) {
          router.replace('/login');
          return;
        }
        if (session.user.role !== 'admin') {
          router.replace('/cobblemon');
          return;
        }
        setAdminName(session.user.display_name);
        setAuthChecked(true);
      })
      .catch(() => {
        if (active) router.replace('/login');
      });
    return () => {
      active = false;
    };
  }, [router]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/cobblemon/hub', { cache: 'no-store' });
      const json = (await res.json()) as AdminHubData;
      setData(json);
      const activeWk = json.weeks.find((w) => w.status === 'active');
      if (activeWk) setSelectedWeekToStart(activeWk.week_number);
    } catch {
      showNotice('err', 'Falha ao carregar dados do servidor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authChecked) refresh();
  }, [authChecked, refresh]);

  useEffect(() => {
    if (
      !isSupabaseConfigured
      || !data?.configured
      || data.championship?.event.status !== 'registration'
    ) {
      return;
    }

    const channel = supabaseClient
      .channel('admin-championship-registration')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'championship_participants' }, () => refresh())
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [data?.championship?.event.status, data?.configured, refresh]);

  const callAdminApi = async (
    url: string,
    payload: Record<string, unknown>,
    actionKey: string,
    successMsg: string
  ) => {
    setBusyAction(actionKey);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        showNotice('err', json.message || json.error || 'Erro ao executar ação.');
        return;
      }
      showNotice('ok', successMsg);
      await refresh();
    } catch {
      showNotice('err', 'Erro de conexão com a API.');
    } finally {
      setBusyAction(null);
    }
  };

  const profileMap = new Map((data?.profiles ?? []).map((p) => [p.id, p]));
  const nameOf = (id: string) => {
    const p = profileMap.get(id);
    return p?.display_name ?? p?.username ?? 'Treinador';
  };
  const avatarOf = (id: string) => {
    const profile = profileMap.get(id);
    return profile ? (
      <TrainerAvatar
        username={profile.username}
        displayName={profile.display_name}
        avatarUrl={profile.avatar_url}
        size={24}
      />
    ) : null;
  };
  const activeWeek = data?.weeks.find((week) => week.status === 'active');
  const timerEnd = activeWeek?.timer_ends_at ? new Date(activeWeek.timer_ends_at) : null;
  const timerExpired = timerEnd !== null && timerEnd.getTime() <= Date.now();

  useEffect(() => {
    setTimerEndInput(toLocalDateTimeValue(activeWeek?.timer_ends_at ?? null));
  }, [activeWeek?.id, activeWeek?.timer_ends_at]);

  const saveTimerEnd = () => {
    const endAt = new Date(timerEndInput);
    if (!timerEndInput || !Number.isFinite(endAt.getTime())) {
      showNotice('err', 'Informe uma data e hora final válidas.');
      return;
    }

    return callAdminApi(
      '/api/admin/weeks',
      { action: 'set_week_timer_end', endAt: endAt.toISOString() },
      'week-timer-end',
      'Data final do campeonato atualizada!'
    );
  };

  if (!authChecked) {
    return (
      <div className="mx-auto max-w-6xl py-16 text-center font-mono text-sm text-slate-400">
        Verificando acesso...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/cobblemon"
            className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 text-[#2bb8ff]" />
            <span>Voltar à Copa WTI</span>
          </Link>
          <h1 className="pixel-heading flex items-center gap-3 text-3xl uppercase text-white sm:text-4xl">
            <Shield className="h-8 w-8 text-[#2bb8ff]" />
            Painel Administrativo WTI
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {adminName && (
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                router.replace('/login');
              }}
              className="rounded-xl border border-white/15 bg-[#0d111d] px-3.5 py-2 font-mono text-xs font-bold text-slate-200 transition hover:border-rose-400/60 hover:text-white"
            >
              Sair · {adminName}
            </button>
          )}
          {notice && (
            <div
              className={cn(
                'rounded-xl border px-4 py-2 font-mono text-xs font-bold',
                notice.type === 'ok'
                  ? 'border-[#4ade80]/50 bg-[#4ade80]/15 text-[#4ade80]'
                  : 'border-rose-500/50 bg-rose-950/50 text-rose-300'
              )}
            >
              {notice.text}
            </div>
          )}

          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0d111d] px-3.5 py-2 font-mono text-xs font-bold text-slate-200 transition hover:border-[#2bb8ff]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </button>
        </div>
      </div>

      {!loading && data && !data.configured && (
        <div className="rounded-2xl border-2 border-amber-400/40 bg-amber-950/25 p-5 font-mono text-xs text-amber-200 space-y-2">
          <p className="text-sm font-bold uppercase text-[#facc15]">
            Supabase não configurado (.env.local ausente)
          </p>
          <p>
            Configure <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> e{' '}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> no <code>.env.local</code>, execute as migrations em{' '}
            <code>supabase/</code> e recarregue esta página para gerenciar torneios, chaves e semanas em tempo real.
          </p>
        </div>
      )}

      {/* ============================================================
          1. INICIAR CAMPEONATO & CHAVEAMENTO (BRACKETS)
         ============================================================ */}
      <section className="space-y-6 rounded-2xl border border-white/10 bg-[#0d111d] p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="pixel-heading flex items-center gap-2 text-xl uppercase text-white">
              <Swords className="h-5 w-5 text-[#2bb8ff]" />
              1. Iniciar Campeonato &amp; Chaveamento
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Abra inscrições para a liga ativa; com seis treinadores inscritos, sorteie a chave.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedWeekToStart}
              onChange={(e) => setSelectedWeekToStart(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-[#070911] px-3 py-2 font-mono text-xs font-bold text-white"
            >
              <option value={1}>Semana 1 · Poké Ball (Cap 20)</option>
              <option value={2}>Semana 2 · Great Ball (Cap 35)</option>
              <option value={3}>Semana 3 · Ultra Ball (Cap 50)</option>
              <option value={4}>Semana 4 · Master Ball (Cap 70)</option>
            </select>

            <label className="flex items-center gap-2 font-mono text-xs font-bold text-slate-300">
              Temporada
              <input
                type="number"
                min={1}
                max={32767}
                value={selectedSeason}
                onChange={(event) => setSelectedSeason(Number(event.target.value))}
                className="w-20 rounded-xl border border-white/15 bg-[#070911] px-2 py-2 text-white"
              />
            </label>

            <button
              type="button"
              disabled={
                busyAction === 'registration'
                || !data?.configured
                || data?.championship?.event.status === 'registration'
                || data?.championship?.event.status === 'bracket_live'
              }
              onClick={() =>
                callAdminApi(
                  '/api/admin/championship',
                  {
                    action: 'open_registration',
                    weekNumber: selectedWeekToStart,
                    seasonNumber: selectedSeason,
                  },
                  'registration',
                  `Inscrições da Semana ${selectedWeekToStart} abertas!`
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#4ade80] px-4 py-2 font-pixel text-xs font-bold uppercase text-[#05200e] transition hover:brightness-110 disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Abrir inscrições
            </button>
          </div>
        </div>

        {/* Active Championship Bracket Manager */}
        {data?.championship ? (
          <div className="space-y-5 rounded-xl border border-white/10 bg-[#060912] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#4ade80]">
                  ATIVO // STATUS: {data.championship.event.status}
                </span>
                <h3 className="pixel-heading text-xl uppercase text-white">
                  {data.championship.event.title}
                </h3>
              </div>

              {data.championship.event.status === 'registration' ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-300">
                    Inscritos: {data.championship.participants.length}/6
                  </span>
                  <button
                    type="button"
                    disabled={
                      busyAction === 'draw'
                      || data.championship.participants.length !== 6
                    }
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/championship',
                        { action: 'draw_bracket', eventId: data.championship?.event.id },
                        'draw',
                        'Chave sorteada! A Copa está ao vivo.'
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2bb8ff]/40 bg-[#2bb8ff]/15 px-3 py-2 font-mono text-xs font-bold text-[#7dd3fc] transition hover:bg-[#2bb8ff]/25 disabled:opacity-40"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    Sortear chave
                  </button>
                </div>
              ) : (
                <span className="rounded-lg border border-[#2bb8ff]/30 bg-[#2bb8ff]/10 px-3 py-1.5 font-mono text-xs text-[#7dd3fc]">
                  Próximas rodadas e 3º lugar são gerados automaticamente
                </span>
              )}
            </div>

            {data.championship.event.status === 'registration' && (
              <div className="flex flex-wrap gap-2">
                {data.championship.participants.map((participant) => (
                  <span
                    key={participant.profile_id}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0d111d] px-3 py-1.5 font-mono text-xs font-bold text-white"
                  >
                    {avatarOf(participant.profile_id)}
                    {nameOf(participant.profile_id)}
                  </span>
                ))}
                {data.championship.participants.length === 0 && (
                  <span className="font-mono text-xs text-slate-500">Aguardando inscrições dos treinadores.</span>
                )}
              </div>
            )}

            {/* Interactive Match Winner Buttons */}
            <div className="grid gap-3 md:grid-cols-2">
              {data.championship.matches.map((m) => (
                <div
                  key={m.id}
                  className="space-y-3 rounded-xl border border-white/10 bg-[#0d111d] p-4 font-mono text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] uppercase text-slate-400">
                    <span>
                      {{
                        round_of_6: 'Rodada inicial',
                        semifinal: 'Semifinal',
                        final: 'Grande final',
                        third_place: '3º lugar',
                      }[m.stage]} · J{m.match_number}
                    </span>
                    <span
                      className={cn(
                        'font-bold',
                        m.status === 'confirmed' ? 'text-[#4ade80]' : 'text-amber-300'
                      )}
                    >
                      {m.status === 'confirmed'
                        ? `VENCEDOR: ${nameOf(m.winner_profile_id ?? '')}${m.result_method === 'forfeit' ? ' · W.O.' : m.result_method === 'admin_decision' ? ' · ADMIN' : ''}`
                        : m.status === 'awaiting_admin' ? 'AGUARDANDO DECISÃO ADMIN' : 'AGUARDANDO'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-sm font-bold text-white">
                    <span className="inline-flex min-w-0 items-center gap-2">
                      {avatarOf(m.player_a_profile_id)}
                      <span className="truncate">{nameOf(m.player_a_profile_id)}</span>
                    </span>
                    <span className="text-xs text-slate-500">vs</span>
                    <span className="inline-flex min-w-0 items-center gap-2 text-right">
                      <span className="truncate">{nameOf(m.player_b_profile_id)}</span>
                      {avatarOf(m.player_b_profile_id)}
                    </span>
                  </div>

                  {m.status !== 'confirmed' && (
                    <label className="flex items-center gap-2 pt-1 font-mono text-[10px] uppercase text-slate-400">
                      Tipo de resultado
                      <select
                        value={resultMethods[m.id] ?? 'battle'}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (value === 'battle' || value === 'forfeit' || value === 'admin_decision') {
                            setResultMethods((current) => ({ ...current, [m.id]: value }));
                          }
                        }}
                        className="rounded-lg border border-white/15 bg-[#070911] px-2 py-1 text-slate-200"
                      >
                        <option value="battle">Combate</option>
                        <option value="forfeit">W.O.</option>
                        <option value="admin_decision">Decisão admin</option>
                      </select>
                    </label>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyAction === m.id || m.status === 'confirmed'}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/championship',
                          {
                            action: 'record_match',
                            matchId: m.id,
                            winnerProfileId: m.player_a_profile_id,
                            resultMethod: resultMethods[m.id] ?? 'battle',
                          },
                          m.id,
                          `Vitória registrada para ${nameOf(m.player_a_profile_id)}!`
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2 py-1.5 text-[11px] font-bold transition',
                        m.winner_profile_id === m.player_a_profile_id
                          ? 'border-[#4ade80] bg-[#4ade80]/20 text-[#4ade80]'
                          : 'border-white/10 bg-[#070911] text-slate-300 hover:border-[#4ade80]/60'
                      )}
                    >
                      Vitória A
                    </button>

                    <button
                      type="button"
                      disabled={busyAction === m.id || m.status === 'confirmed'}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/championship',
                          {
                            action: 'record_match',
                            matchId: m.id,
                            winnerProfileId: m.player_b_profile_id,
                            resultMethod: resultMethods[m.id] ?? 'battle',
                          },
                          m.id,
                          `Vitória registrada para ${nameOf(m.player_b_profile_id)}!`
                        )
                      }
                      className={cn(
                        'rounded-lg border px-2 py-1.5 text-[11px] font-bold transition',
                        m.winner_profile_id === m.player_b_profile_id
                          ? 'border-[#4ade80] bg-[#4ade80]/20 text-[#4ade80]'
                          : 'border-white/10 bg-[#070911] text-slate-300 hover:border-[#4ade80]/60'
                      )}
                    >
                      Vitória B
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/15 bg-[#060912] p-6 text-center font-mono text-xs text-slate-400">
            Nenhum campeonato iniciado ainda. Selecione os participantes e clique em &ldquo;Iniciar Campeonato&rdquo;.
          </div>
        )}
      </section>

      {/* ============================================================
          2. CONTROLE DE SEMANAS & LEVEL CAPS (REAL SUPABASE)
         ============================================================ */}
      <section className="space-y-6 rounded-2xl border border-white/10 bg-[#0d111d] p-6">
        <div className="border-b border-white/10 pb-4">
          <h2 className="pixel-heading flex items-center gap-2 text-xl uppercase text-white">
            <Trophy className="h-5 w-5 text-[#facc15]" />
            2. Controle de Semanas &amp; Level Caps
          </h2>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Alterna a semana ativa no site e sincroniza o Level Cap com o servidor Minecraft.
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-[#2bb8ff]/25 bg-[#081224] p-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
              Prazo final do campeonato{activeWeek ? ` · Semana ${activeWeek.week_number}` : ''}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-300">
              {!activeWeek
                ? 'Defina uma semana ativa para configurar o prazo.'
                : activeWeek.timer_started_at && timerEnd
                  ? `${timerExpired ? 'Prazo encerrado' : 'Encerra em'} ${timerEnd.toLocaleString('pt-BR')}`
                  : 'Sem data definida · ao iniciar, o prazo padrão será de sete dias.'}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Data e hora final (local)
              <input
                type="datetime-local"
                value={timerEndInput}
                onChange={(event) => setTimerEndInput(event.target.value)}
                disabled={!activeWeek || !data?.configured}
                className="rounded-lg border border-white/15 bg-[#070911] px-3 py-2 text-xs text-white disabled:opacity-40"
              />
            </label>
            <button
              type="button"
              disabled={
                busyAction === 'week-timer-end'
                || !data?.configured
                || !activeWeek
                || !timerEndInput
              }
              onClick={saveTimerEnd}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2bb8ff]/40 bg-[#2bb8ff]/15 px-4 py-2 font-mono text-xs font-bold uppercase text-[#7dd3fc] transition hover:bg-[#2bb8ff]/25 disabled:opacity-40"
            >
              Salvar data final
            </button>
            <button
              type="button"
              disabled={
                busyAction === 'week-timer'
                || !data?.configured
                || !activeWeek
                || Boolean(activeWeek.timer_started_at)
              }
              onClick={() =>
                callAdminApi(
                  '/api/admin/weeks',
                  { action: 'start_week_timer' },
                  'week-timer',
                  'Timer de sete dias iniciado!'
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#4ade80]/40 bg-[#4ade80]/15 px-4 py-2 font-mono text-xs font-bold uppercase text-[#86efac] transition hover:bg-[#4ade80]/25 disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              {activeWeek?.timer_started_at ? 'Timer iniciado' : 'Iniciar timer de 7 dias'}
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {(data?.weeks ?? []).map((week) => (
            <div
              key={week.id}
              className={cn(
                'flex flex-col justify-between gap-4 rounded-xl border-2 bg-[#070911] p-4',
                week.status === 'active'
                  ? 'border-[#2bb8ff] shadow-[0_0_24px_rgba(43,184,255,0.18)]'
                  : 'border-white/10'
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Image
                    src={WEEK_BALLS[week.week_number] ?? WEEK_BALLS[1]}
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain [image-rendering:pixelated]"
                  />
                  <div>
                    <span className="font-mono text-xs font-bold uppercase text-white">
                      Semana {week.week_number} · {week.title}
                    </span>
                    <span className="block font-mono text-[11px] text-slate-400">
                      Level Cap: <strong className="text-[#2bb8ff]">LVL {week.level_cap}</strong>
                    </span>
                  </div>
                </div>

                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase',
                    week.status === 'active'
                      ? 'bg-[#4ade80]/15 text-[#4ade80]'
                      : week.status === 'finished'
                        ? 'bg-[#facc15]/15 text-[#facc15]'
                        : 'bg-white/10 text-slate-400'
                  )}
                >
                  {week.status}
                </span>
              </div>

              {week.status !== 'active' && (
                <button
                  type="button"
                  disabled={busyAction === week.id}
                  onClick={() =>
                    callAdminApi(
                      '/api/admin/weeks',
                      { action: 'set_active_week', weekNumber: week.week_number },
                      week.id,
                      `Semana ${week.week_number} (Cap ${week.level_cap}) definida como ativa!`
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-xs font-bold uppercase text-white transition hover:border-[#2bb8ff] hover:bg-[#2bb8ff]/15"
                >
                  <Check className="h-3.5 w-3.5 text-[#4ade80]" />
                  Ativar Semana {week.week_number}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================
          3. CONTROLE DE SMPS
         ============================================================ */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0d111d] p-6">
        <h2 className="pixel-heading text-xl uppercase text-white">
          3. Controle de SMPs
        </h2>
        <div className="space-y-3">
          {(data?.smps ?? []).map((smp) => (
            <div
              key={smp.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070911] p-4"
            >
              <div>
                <span className="font-display text-base font-bold uppercase text-white">
                  {smp.name}
                </span>
                <span className="block font-mono text-xs text-slate-400">
                  /{smp.slug}
                </span>
              </div>

              <button
                type="button"
                disabled={busyAction === smp.id}
                onClick={() =>
                  callAdminApi(
                    '/api/admin/weeks',
                    {
                      action: 'toggle_smp',
                      smpId: smp.id,
                      status: smp.status === 'open' ? 'locked' : 'open',
                    },
                    smp.id,
                    `Status de ${smp.name} atualizado!`
                  )
                }
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold uppercase transition',
                  smp.status === 'open'
                    ? 'border-rose-500/40 bg-rose-950/40 text-rose-300 hover:bg-rose-600 hover:text-white'
                    : 'border-[#4ade80]/40 bg-[#4ade80]/15 text-[#4ade80] hover:bg-[#4ade80] hover:text-black'
                )}
              >
                {smp.status === 'open' ? (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Trancar
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5" /> Liberar
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
