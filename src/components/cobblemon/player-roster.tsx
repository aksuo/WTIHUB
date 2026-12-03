'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Users, Trophy, Flame, Shield, ArrowUpRight } from 'lucide-react';
import { CobblemonPlayer, CobblemonResult } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface PlayerRosterProps {
  players: CobblemonPlayer[];
  results?: CobblemonResult[];
  isFinished?: boolean;
}

export function PlayerRoster({ players, results = [], isFinished = false }: PlayerRosterProps) {
  // If finished, show official podium ranking
  if (isFinished && results.length > 0) {
    return (
      <div className="relative w-full my-12 space-y-6 select-none">
        <div className="flex items-center gap-3 pb-3 border-b-4 border-[#ffd000]">
          <Trophy className="w-8 h-8 text-[#ffd000]" />
          <div>
            <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">
              PÓDIO DO CAMPEONATO // FASE CONCLUÍDA
            </h3>
            <span className="text-xs font-mono text-neutral-400 uppercase">
              CLASSIFICAÇÃO OFICIAL E PONTUAÇÃO DO RANKING WTI
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {results.map((res, idx) => (
            <motion.div
              key={res.id}
              whileHover={{ y: -4, rotate: idx === 0 ? 0 : idx === 1 ? -1 : 1 }}
              className={cn(
                "relative p-6 border-4 -skew-x-3 transition-all",
                res.position === 1
                  ? "bg-[#ffd000] text-black border-black p5-shadow-black z-10 scale-105"
                  : res.position === 2
                  ? "bg-[#1a1a1a] text-white border-neutral-400 p5-shadow-white"
                  : "bg-[#111111] text-white border-amber-800"
              )}
            >
              <div className="flex items-center justify-between mb-4">
                <span
                  className={cn(
                    "text-4xl font-black italic font-mono tracking-tighter",
                    res.position === 1 ? "text-black" : "text-[#ffd000]"
                  )}
                >
                  #{res.position}
                </span>
                <span
                  className={cn(
                    "font-mono text-xs font-black px-2 py-0.5 border uppercase",
                    res.position === 1 ? "bg-black text-[#ffd000] border-black" : "bg-black text-white border-white"
                  )}
                >
                  +{res.pointsEarned} PTS
                </span>
              </div>

              <div className="text-2xl font-black italic uppercase tracking-tight mb-2">
                {res.player?.profile?.displayName ?? 'Treinador'}
              </div>

              {res.notes && (
                <p
                  className={cn(
                    "text-xs font-mono mt-2",
                    res.position === 1 ? "text-neutral-900 font-bold" : "text-neutral-400"
                  )}
                >
                  {res.notes}
                </p>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // Active or regular week roster: Party Selection screen
  return (
    <div className="relative w-full my-12 space-y-6 select-none">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b-4 border-white">
        <div className="flex items-center gap-3">
          <Users className="w-8 h-8 text-[#E60012]" />
          <div>
            <span className="text-[10px] font-mono font-black uppercase text-[#E60012] tracking-widest block">
              // ACTIVE COMPETITORS
            </span>
            <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white">
              ROSTER DOS 6 TREINADORES // EQUIPES REGISTRADAS
            </h3>
          </div>
        </div>
        <span className="text-xs font-mono uppercase bg-neutral-900 border border-neutral-800 px-3 py-1 text-neutral-300">
          6/6 TREINADORES ATIVOS
        </span>
      </div>

      {/* 6 Players Grid with RPG Character Roster Feel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {players.map((player, idx) => {
          const rotationAngle = idx % 2 === 0 ? '-rotate-1' : 'rotate-1';

          return (
            <motion.div
              key={player.id}
              whileHover={{ y: -6, scale: 1.02 }}
              className={cn(
                "relative bg-[#0A0A0A] border-2 border-neutral-700 hover:border-white p-5 transition-all p5-shadow-black group overflow-hidden",
                rotationAngle
              )}
            >
              {/* Halftone pop background */}
              <div className="absolute inset-0 p5-halftone opacity-20 pointer-events-none" />

              {/* Player Header */}
              <div className="relative z-10 flex items-center justify-between pb-3 mb-4 border-b-2 border-neutral-800 group-hover:border-[#E60012] transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-black border-2 border-white flex items-center justify-center font-black font-mono text-xl text-white -skew-x-12 group-hover:bg-[#E60012] group-hover:border-black transition-colors shadow-md">
                    {player.profile?.initials ?? `P${idx + 1}`}
                  </div>

                  <div>
                    <h4 className="font-black italic text-lg uppercase text-white group-hover:text-[#E60012] transition-colors leading-none">
                      {player.profile?.displayName ?? `Trainer ${idx + 1}`}
                    </h4>
                    <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest block mt-1">
                      @{player.profile?.username ?? 'wti_player'}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-mono font-black text-[#E60012] uppercase block">
                    {player.points} PTS
                  </span>
                  <span className="text-[9px] font-mono text-neutral-500 uppercase">
                    RANKING
                  </span>
                </div>
              </div>

              {/* Pokemon Team Slots */}
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 uppercase">
                  <span>EQUIPE REGISTRADA</span>
                  <span>{player.team.length}/6 SLOTS</span>
                </div>

                {player.team.length === 0 ? (
                  <div className="p-4 border-2 border-dashed border-neutral-800 text-center text-xs font-mono text-neutral-600 uppercase">
                    Time sob sigilo tático
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {player.team.map((pkmn, pkmnIdx) => (
                      <div
                        key={pkmnIdx}
                        className="bg-black border border-neutral-800 p-2 text-xs flex flex-col justify-between hover:border-[#E60012] transition-colors -skew-x-3"
                      >
                        <div className="flex items-center justify-between font-bold text-white">
                          <span className="truncate">{pkmn.species}</span>
                          <span className="text-[10px] font-mono text-[#E60012] font-black">
                            L{pkmn.level}
                          </span>
                        </div>
                        {pkmn.item && (
                          <span className="text-[9px] text-neutral-400 truncate font-mono mt-0.5">
                            @{pkmn.item}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Badges & Details */}
              <div className="relative z-10 mt-4 pt-3 border-t border-neutral-900 flex items-center justify-between text-[10px] font-mono text-neutral-500 uppercase">
                <span>INSÍGNIAS: {player.badges.length}</span>
                <span className="text-neutral-400 group-hover:text-white transition-colors flex items-center gap-1 font-bold">
                  VER BUILD <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
