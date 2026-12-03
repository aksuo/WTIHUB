'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  CheckCircle2,
  Trophy,
  Users,
  ChevronDown,
  Layers,
  Sparkles,
  Sword
} from 'lucide-react';
import { CobblemonWeek, CobblemonPlayer, CobblemonResult } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface WeekDetailsProps {
  week: CobblemonWeek;
  players: CobblemonPlayer[];
  results?: CobblemonResult[];
}

export function WeekDetails({ week, players, results = [] }: WeekDetailsProps) {
  const [openRuleIndex, setOpenRuleIndex] = useState<number | null>(0);

  const toggleRule = (index: number) => {
    setOpenRuleIndex(openRuleIndex === index ? null : index);
  };

  return (
    <div className="space-y-12 w-full">
      {/* 1. HERO CAP BANNER (Persona 5 style bold angled block) */}
      <div className="relative border-2 border-white bg-[#0A0A0A] p-6 md:p-10 overflow-hidden">
        {/* Background accent block */}
        <div className="absolute -top-12 -right-12 w-96 h-96 bg-[#E60012]/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-0 bg-[#E60012] text-white font-mono text-xs font-black uppercase px-6 py-1.5 -skew-x-12 translate-x-2">
          {week.isActive ? 'Fase Ativa em Progresso' : week.isFinished ? 'Fase Concluída' : 'Fase Futura'}
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-mono font-bold tracking-widest text-[#E60012] uppercase">
              Semana {week.weekNumber.toString().padStart(2, '0')} // WTI Cobblemon Series
            </span>
            <h1 className="text-3xl md:text-5xl font-black uppercase italic tracking-tight text-white">
              {week.title}
            </h1>
            <p className="text-sm md:text-base text-neutral-400 font-normal leading-relaxed">
              Consulte as restrições oficiais de criação, batalhas e espécies válidas para o torneio deste ciclo.
            </p>
          </div>

          {/* Level Cap Card Callout */}
          <div className="bg-[#141414] border-2 border-[#E60012] p-5 md:p-6 -skew-x-3 shadow-[0_0_30px_rgba(230,0,18,0.25)] shrink-0 text-center md:text-right">
            <span className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-widest block">
              Level Cap Máximo
            </span>
            <div className="text-5xl md:text-6xl font-black italic tracking-tighter text-white">
              LVL <span className="text-[#E60012]">{week.levelCap}</span>
            </div>
            <span className="text-[11px] font-mono text-neutral-400 uppercase block mt-1">
              Pokémon acima desqualificado
            </span>
          </div>
        </div>
      </div>

      {/* 2. REGRAS & ITENS PERMITIDOS (Sanfonas / Accordion) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Accordion Regras */}
        <div className="border border-neutral-800 bg-[#0D0D0D] p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-neutral-800">
            <ShieldAlert className="w-5 h-5 text-[#E60012]" />
            <h3 className="text-lg font-black uppercase tracking-tight italic text-white">
              Regras do Torneio da Semana
            </h3>
          </div>

          <div className="space-y-3">
            {week.rules.map((rule, idx) => {
              const isOpen = openRuleIndex === idx;
              return (
                <div key={idx} className="border border-neutral-800/80 bg-[#121212] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleRule(idx)}
                    className="w-full flex items-center justify-between p-4 text-left font-bold text-sm uppercase transition-colors hover:bg-neutral-900"
                  >
                    <span className="flex items-center gap-2 text-white">
                      <span className="text-xs font-mono text-[#E60012] font-black">
                        #{idx + 1}
                      </span>
                      {rule.title}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-neutral-400 transition-transform duration-200",
                        isOpen && "rotate-180 text-[#E60012]"
                      )}
                    />
                  </button>

                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="px-4 pb-4 pt-1 text-sm text-neutral-300 font-normal leading-relaxed border-t border-neutral-800/60 bg-neutral-950/60"
                    >
                      <p>{rule.description}</p>
                      <span className="inline-block mt-2 text-[10px] font-mono uppercase bg-neutral-900 text-neutral-400 px-2 py-0.5 border border-neutral-800">
                        Categoria: {rule.category}
                      </span>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Lista: O que é permitido */}
        <div className="border border-neutral-800 bg-[#0D0D0D] p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-neutral-800">
            <CheckCircle2 className="w-5 h-5 text-[#00FF66]" />
            <h3 className="text-lg font-black uppercase tracking-tight italic text-white">
              Itens, TMs & Criação Liberados
            </h3>
          </div>

          <div className="space-y-4">
            {week.allowedThings.map((cat, idx) => (
              <div key={idx} className="space-y-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
                  {cat.category}
                </span>
                <ul className="space-y-1.5">
                  {cat.items.map((item, itemIdx) => (
                    <li
                      key={itemIdx}
                      className="flex items-start gap-2 text-sm text-neutral-300 bg-neutral-950 p-2.5 border border-neutral-800/60 font-mono"
                    >
                      <span className="text-[#00FF66] font-bold">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. SEÇÃO DE JOGADORES (OU RANKING FINAL SE FINISHED) */}
      {week.isFinished && results.length > 0 ? (
        /* RANKING FINAL DA SEMANA */
        <div className="border-2 border-yellow-500 bg-[#0D0D0D] p-6 md:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <Trophy className="w-6 h-6 text-yellow-500" />
            <div>
              <h3 className="text-xl font-black uppercase tracking-tight italic text-white">
                Resultado Oficial do Campeonato — Semana {week.weekNumber}
              </h3>
              <p className="text-xs font-mono text-neutral-400 uppercase">
                Pontuações computadas para o ranking geral da WTI
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {results.map((res) => (
              <div
                key={res.id}
                className={cn(
                  "p-5 border-2 -skew-x-2 transition-all flex flex-col justify-between",
                  res.position === 1
                    ? "bg-yellow-500/10 border-yellow-500 text-white shadow-[0_0_20px_rgba(234,179,8,0.2)]"
                    : res.position === 2
                    ? "bg-neutral-800/20 border-neutral-400 text-white"
                    : res.position === 3
                    ? "bg-amber-900/10 border-amber-700 text-white"
                    : "bg-neutral-950 border-neutral-800 text-neutral-300"
                )}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl font-black font-mono italic">
                    #{res.position}
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 bg-black border border-current uppercase">
                    +{res.pointsEarned} PTS
                  </span>
                </div>
                <div className="font-bold text-base uppercase">
                  {res.player?.profile?.displayName ?? 'Treinador WTI'}
                </div>
                {res.notes && (
                  <p className="text-xs text-neutral-400 mt-2 font-mono">{res.notes}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ROSTER DOS 6 JOGADORES & SEUS TIMES */
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-[#E60012]" />
              <h3 className="text-xl font-black uppercase tracking-tight italic text-white">
                Roster dos 6 Treinadores & Equipes Registradas
              </h3>
            </div>
            <span className="text-xs font-mono uppercase text-neutral-400">
              {players.length}/6 Registrados
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {players.map((player, idx) => (
              <div
                key={player.id}
                className="border-2 border-neutral-800 bg-[#0F0F0F] hover:border-white transition-all p-5 flex flex-col justify-between group"
              >
                <div>
                  {/* Player Header */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-neutral-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-neutral-900 border border-neutral-700 flex items-center justify-center font-black font-mono text-white -skew-x-6 group-hover:bg-[#E60012] group-hover:border-[#E60012] transition-colors">
                        {player.profile?.initials ?? `P${idx + 1}`}
                      </div>
                      <div>
                        <h4 className="font-black text-sm uppercase text-white group-hover:text-[#E60012] transition-colors">
                          {player.profile?.displayName ?? `Player ${idx + 1}`}
                        </h4>
                        <span className="text-[11px] font-mono text-neutral-500">
                          @{player.profile?.username ?? `wti_player_${idx + 1}`}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-[#E60012] uppercase block">
                        {player.points} PTS
                      </span>
                      <span className="text-[10px] font-mono text-neutral-500">Geral</span>
                    </div>
                  </div>

                  {/* Team Pokemon Mini Badges */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                      Equipe Inscrita ({player.team.length}/6):
                    </span>

                    {player.team.length === 0 ? (
                      <div className="p-3 border border-dashed border-neutral-800 text-center text-xs font-mono text-neutral-600">
                        Time ainda não divulgado
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {player.team.map((pkmn, pkmnIdx) => (
                          <div
                            key={pkmnIdx}
                            className="bg-black border border-neutral-800 p-2 text-xs flex flex-col justify-between hover:border-neutral-600 transition-colors"
                          >
                            <div className="flex items-center justify-between font-bold text-white">
                              <span className="truncate">{pkmn.species}</span>
                              <span className="text-[10px] font-mono text-[#E60012]">
                                L{pkmn.level}
                              </span>
                            </div>
                            {pkmn.item && (
                              <span className="text-[10px] text-neutral-500 truncate font-mono">
                                @ {pkmn.item}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-neutral-800/80 flex items-center justify-between text-[11px] font-mono text-neutral-500">
                  <span>Badges: {player.badges.length}</span>
                  <span className="text-neutral-400 group-hover:text-white transition-colors">
                    Detalhes do Treinador →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
