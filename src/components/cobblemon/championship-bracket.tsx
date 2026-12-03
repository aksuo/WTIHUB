'use client';

import React from 'react';
import { Check, Clock, Crown, Swords } from 'lucide-react';
import type { PokemonTeamMember } from '@/domain/entities/cobblemon';
import { TrainerAvatar } from '@/components/layout/trainer-avatar';
import { cn } from '@/lib/utils';

export interface BracketProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string | null;
}

export interface BracketMatch {
  id: string;
  stage: 'round_of_6' | 'semifinal' | 'final' | 'third_place';
  round_number: number;
  match_number: number;
  player_a_profile_id: string;
  player_b_profile_id: string;
  status: 'scheduled' | 'awaiting_admin' | 'confirmed' | 'cancelled';
  winner_profile_id: string | null;
  is_draw: boolean;
  result_method: 'battle' | 'forfeit' | 'admin_decision';
}

export interface BracketParticipant {
  profile_id: string;
  seed: number | null;
  team_snapshot?: PokemonTeamMember[];
}

export interface ChampionshipLoot {
  champion?: Array<{ item: string; count: number }>;
  runner_up?: Array<{ item: string; count: number }>;
  third_place?: Array<{ item: string; count: number }>;
}

export interface BracketStanding {
  profile_id: string;
  display_name: string;
  username: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
}

interface ChampionshipBracketProps {
  eventTitle: string;
  eventStatus: string;
  matches: BracketMatch[];
  standings: BracketStanding[];
  profiles: BracketProfile[];
  participants?: BracketParticipant[];
  loot?: ChampionshipLoot;
}

export function ChampionshipBracket({
  eventTitle,
  eventStatus,
  matches,
  standings,
  profiles,
  participants = [],
  loot,
}: ChampionshipBracketProps) {
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const nameOf = (id: string) => {
    const p = profileMap.get(id);
    return p?.display_name ?? p?.username ?? 'Treinador';
  };
  const profileOf = (id: string): BracketProfile =>
    profileMap.get(id) ?? { id, username: '', display_name: nameOf(id) };
  const teamOf = (id: string) =>
    participants.find((participant) => participant.profile_id === id)?.team_snapshot
      ?.map((member) => member.nickname?.trim() || member.species) ?? [];

  const openingMatches = matches.filter((m) => m.stage === 'round_of_6');
  const semifinals = matches.filter((m) => m.stage === 'semifinal');
  const finalMatch = matches.find((m) => m.stage === 'final') ?? null;
  const thirdPlaceMatch = matches.find((m) => m.stage === 'third_place') ?? null;
  const byePlayers = participants
    .filter((participant) => participant.seed === 1 || participant.seed === 2)
    .sort((a, b) => (a.seed ?? 0) - (b.seed ?? 0));

  return (
    <section className="space-y-6 rounded-2xl border border-white/10 bg-[#0b101d] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2bb8ff]/40 bg-[#2bb8ff]/10 text-[#2bb8ff]">
            <Swords className="h-5 w-5" />
          </span>
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
              CHAVEAMENTO OFICIAL // SINCRONIZADO COM O MINECRAFT
            </span>
            <h2 className="pixel-heading text-2xl uppercase text-white">{eventTitle}</h2>
          </div>
        </div>

        <span className="rounded-full border border-[#4ade80]/40 bg-[#4ade80]/15 px-3 py-1 font-mono text-xs font-bold uppercase text-[#4ade80]">
          {eventStatus === 'completed'
            ? 'CAMPEONATO ENCERRADO'
            : eventStatus === 'bracket_live'
              ? 'CHAVE AO VIVO'
              : 'PREPARANDO'}
        </span>
      </div>

      {/* Standings Table */}
      {standings.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#060912]">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Treinador</th>
                <th className="px-3 py-2.5 text-center">J</th>
                <th className="px-3 py-2.5 text-center">V</th>
                <th className="px-3 py-2.5 text-center">E</th>
                <th className="px-3 py-2.5 text-center">D</th>
                <th className="px-4 py-2.5 text-right">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row, idx) => (
                <tr key={row.profile_id} className="border-b border-white/5 last:border-b-0">
                  <td className="px-4 py-2.5 font-black text-[#facc15]">{idx + 1}</td>
                  <td className="px-4 py-2.5 font-bold text-white">
                    <span className="inline-flex items-center gap-2">
                      <TrainerAvatar
                        username={row.username}
                        displayName={row.display_name}
                        avatarUrl={profileMap.get(row.profile_id)?.avatar_url}
                        size={28}
                      />
                      {row.display_name}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center text-slate-300">{row.played}</td>
                  <td className="px-3 py-2.5 text-center text-[#4ade80]">{row.wins}</td>
                  <td className="px-3 py-2.5 text-center text-slate-400">{row.draws}</td>
                  <td className="px-3 py-2.5 text-center text-rose-400">{row.losses}</td>
                  <td className="px-4 py-2.5 text-right font-black text-[#2bb8ff]">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Six-player knockout bracket */}
      {(openingMatches.length > 0 || semifinals.length > 0 || finalMatch || thirdPlaceMatch) && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#facc15]">
            <Crown className="h-4 w-4" />
            Chave eliminatória · sorteio
          </h3>

          {byePlayers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {byePlayers.map((participant) => (
                <span
                  key={participant.profile_id}
                  className="rounded-lg border border-[#facc15]/30 bg-[#facc15]/10 px-3 py-1.5 font-mono text-[11px] text-[#fde68a]"
                >
                  {nameOf(participant.profile_id)} · avanço direto à semifinal
                </span>
              ))}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {openingMatches.map((m) => (
              <MatchCard
                key={m.id}
                label={`Rodada inicial ${m.match_number}`}
                playerA={nameOf(m.player_a_profile_id)}
                playerB={nameOf(m.player_b_profile_id)}
                profileA={profileOf(m.player_a_profile_id)}
                profileB={profileOf(m.player_b_profile_id)}
                winnerId={m.winner_profile_id}
                playerAId={m.player_a_profile_id}
                playerBId={m.player_b_profile_id}
                teamA={teamOf(m.player_a_profile_id)}
                teamB={teamOf(m.player_b_profile_id)}
                isDraw={m.is_draw}
                status={m.status}
              />
            ))}

            {semifinals.map((m) => (
              <MatchCard
                key={m.id}
                label={`Semifinal ${m.match_number}`}
                playerA={nameOf(m.player_a_profile_id)}
                playerB={nameOf(m.player_b_profile_id)}
                profileA={profileOf(m.player_a_profile_id)}
                profileB={profileOf(m.player_b_profile_id)}
                winnerId={m.winner_profile_id}
                playerAId={m.player_a_profile_id}
                playerBId={m.player_b_profile_id}
                teamA={teamOf(m.player_a_profile_id)}
                teamB={teamOf(m.player_b_profile_id)}
                isDraw={m.is_draw}
                status={m.status}
                highlight
              />
            ))}

            {finalMatch && (
              <div className="md:col-span-2">
                <MatchCard
                  label="Grande Final"
                  playerA={nameOf(finalMatch.player_a_profile_id)}
                  playerB={nameOf(finalMatch.player_b_profile_id)}
                  profileA={profileOf(finalMatch.player_a_profile_id)}
                  profileB={profileOf(finalMatch.player_b_profile_id)}
                  winnerId={finalMatch.winner_profile_id}
                  playerAId={finalMatch.player_a_profile_id}
                  playerBId={finalMatch.player_b_profile_id}
                  teamA={teamOf(finalMatch.player_a_profile_id)}
                  teamB={teamOf(finalMatch.player_b_profile_id)}
                  isDraw={finalMatch.is_draw}
                  status={finalMatch.status}
                  isFinal
                />
              </div>
            )}
            {thirdPlaceMatch && (
              <div className="md:col-span-2">
                <MatchCard
                  label="Disputa pelo 3º lugar"
                  playerA={nameOf(thirdPlaceMatch.player_a_profile_id)}
                  playerB={nameOf(thirdPlaceMatch.player_b_profile_id)}
                  profileA={profileOf(thirdPlaceMatch.player_a_profile_id)}
                  profileB={profileOf(thirdPlaceMatch.player_b_profile_id)}
                  winnerId={thirdPlaceMatch.winner_profile_id}
                  playerAId={thirdPlaceMatch.player_a_profile_id}
                  playerBId={thirdPlaceMatch.player_b_profile_id}
                  teamA={teamOf(thirdPlaceMatch.player_a_profile_id)}
                  teamB={teamOf(thirdPlaceMatch.player_b_profile_id)}
                  isDraw={thirdPlaceMatch.is_draw}
                  status={thirdPlaceMatch.status}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {loot && (
        <div className="grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
          {([
            ['Campeão', loot.champion],
            ['Vice-campeão', loot.runner_up],
            ['3º lugar', loot.third_place],
          ] as const).map(([label, rewards]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-[#060912] p-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#facc15]">{label}</p>
              <p className="mt-1 font-mono text-xs text-slate-300">
                {rewards?.length
                  ? rewards.map((reward) => `${reward.count}× ${reward.item.replace('cobblemon:', '')}`).join(' · ')
                  : 'Sem recompensa definida'}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function MatchCard({
  label,
  playerA,
  playerB,
  profileA,
  profileB,
  playerAId,
  playerBId,
  teamA,
  teamB,
  winnerId,
  isDraw,
  status,
  highlight = false,
  isFinal = false,
}: {
  label: string;
  playerA: string;
  playerB: string;
  profileA: BracketProfile;
  profileB: BracketProfile;
  playerAId: string;
  playerBId: string;
  teamA: string[];
  teamB: string[];
  winnerId: string | null;
  isDraw: boolean;
  status: string;
  highlight?: boolean;
  isFinal?: boolean;
}) {
  const aWon = status === 'confirmed' && winnerId === playerAId;
  const bWon = status === 'confirmed' && winnerId === playerBId;

  return (
    <div
      className={cn(
        'rounded-xl border p-3.5 font-mono text-xs transition',
        isFinal
          ? 'border-[#facc15]/60 bg-gradient-to-r from-[#140a24] via-[#1b102d] to-[#140a24]'
          : highlight
            ? 'border-[#2bb8ff]/40 bg-[#081224]'
            : 'border-white/10 bg-[#060912]'
      )}
    >
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-wider">
        <span className={isFinal ? 'font-bold text-[#facc15]' : 'text-slate-400'}>{label}</span>
        {status === 'confirmed' ? (
          <span className="inline-flex items-center gap-1 text-[#4ade80]">
            <Check className="h-3 w-3" /> {isDraw ? 'Empate' : 'Confirmado'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Clock className="h-3 w-3" /> Pendente
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex min-w-0 items-center gap-2 font-bold',
            aWon ? 'text-[#4ade80]' : bWon ? 'text-slate-500 line-through' : 'text-white'
          )}
        >
          <TrainerAvatar
            username={profileA.username}
            displayName={profileA.display_name}
            avatarUrl={profileA.avatar_url}
            size={28}
          />
          <span className="truncate">{playerA}</span>
        </span>
        <span className="text-[10px] text-slate-500">×</span>
        <span
          className={cn(
            'inline-flex min-w-0 items-center gap-2 text-right font-bold',
            bWon ? 'text-[#4ade80]' : aWon ? 'text-slate-500 line-through' : 'text-white'
          )}
        >
          <span className="truncate">{playerB}</span>
          <TrainerAvatar
            username={profileB.username}
            displayName={profileB.display_name}
            avatarUrl={profileB.avatar_url}
            size={28}
          />
        </span>
      </div>
      {(teamA.length > 0 || teamB.length > 0) && (
        <div className="mt-2 grid grid-cols-2 gap-3 border-t border-white/5 pt-2 text-[10px] text-slate-400">
          <p className="truncate" title={teamA.join(' · ')}>
            {teamA.length > 0 ? teamA.join(' · ') : 'Time não sincronizado'}
          </p>
          <p className="truncate text-right" title={teamB.join(' · ')}>
            {teamB.length > 0 ? teamB.join(' · ') : 'Time não sincronizado'}
          </p>
        </div>
      )}
    </div>
  );
}
