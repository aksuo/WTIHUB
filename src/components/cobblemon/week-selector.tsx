'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Trophy, Zap, ShieldCheck, ChevronRight } from 'lucide-react';
import { CobblemonWeek } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface WeekSelectorProps {
  weeks: CobblemonWeek[];
  selectedWeekNumber: number;
  onSelectWeek: (weekNumber: number) => void;
}

export function WeekSelector({
  weeks,
  selectedWeekNumber,
  onSelectWeek,
}: WeekSelectorProps) {
  return (
    <div className="w-full">
      {/* Title bar with Persona 5 slashes */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-3 h-8 bg-[#E60012] -skew-x-12" />
          <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight italic text-white">
            Cronograma de Semanas & Caps
          </h2>
        </div>
        <span className="text-xs font-mono uppercase text-neutral-400">
          Selecione a fase para inspecionar
        </span>
      </div>

      {/* Horizontal Scrollable Carousel Container */}
      <div className="relative w-full overflow-x-auto pb-4 pt-1 scrollbar-thin scrollbar-thumb-[#E60012] scrollbar-track-neutral-900">
        <div className="flex items-stretch gap-4 min-w-max">
          {weeks.map((week) => {
            const isSelected = selectedWeekNumber === week.weekNumber;
            const isClickable = week.isAccessible;

            return (
              <motion.button
                key={week.id}
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onSelectWeek(week.weekNumber)}
                whileHover={isClickable ? { scale: 1.03, y: -4 } : {}}
                whileTap={isClickable ? { scale: 0.98 } : {}}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                className={cn(
                  "relative flex flex-col justify-between w-64 p-5 text-left transition-all border-2 select-none",
                  // Selected state
                  isSelected
                    ? "bg-white text-black border-white shadow-[0_0_25px_rgba(230,0,18,0.5)] z-20"
                    : isClickable
                    ? "bg-[#111111] text-white border-neutral-700 hover:border-[#E60012] hover:bg-[#181818]"
                    : "bg-[#0A0A0A] text-neutral-500 border-neutral-900 cursor-not-allowed opacity-60 backdrop-blur-md"
                )}
              >
                {/* Slanted Accent Border for Selected Week */}
                {isSelected && (
                  <div className="absolute top-0 right-0 w-0 h-0 border-t-[28px] border-t-[#E60012] border-l-[28px] border-l-transparent" />
                )}

                {/* Top Week Header */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={cn(
                        "text-xs font-mono font-black tracking-widest px-2 py-0.5 -skew-x-6 uppercase",
                        isSelected
                          ? "bg-black text-white"
                          : week.isActive
                          ? "bg-[#E60012] text-white"
                          : week.isFinished
                          ? "bg-yellow-500 text-black"
                          : "bg-neutral-800 text-neutral-500"
                      )}
                    >
                      Semana {week.weekNumber.toString().padStart(2, '0')}
                    </span>

                    {/* Status Icons */}
                    {week.isActive && (
                      <span className="flex items-center gap-1 text-[11px] font-bold font-mono text-[#E60012] uppercase animate-pulse">
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        Atual
                      </span>
                    )}
                    {week.isFinished && (
                      <span className="flex items-center gap-1 text-[11px] font-bold font-mono text-yellow-500 uppercase">
                        <Trophy className="w-3.5 h-3.5" />
                        Concluída
                      </span>
                    )}
                    {week.isLocked && (
                      <span className="flex items-center gap-1 text-[11px] font-mono text-neutral-500 uppercase">
                        <Lock className="w-3.5 h-3.5" />
                        Trancada
                      </span>
                    )}
                  </div>

                  {/* Week Title */}
                  <h3
                    className={cn(
                      "text-lg font-black uppercase tracking-tight line-clamp-1 italic mb-4",
                      isSelected ? "text-black" : "text-white"
                    )}
                  >
                    {week.title}
                  </h3>
                </div>

                {/* Level Cap Big Metric */}
                <div
                  className={cn(
                    "p-3 border -skew-x-3 transition-colors mb-4",
                    isSelected
                      ? "bg-neutral-100 border-black/30"
                      : week.isActive
                      ? "bg-black/60 border-[#E60012]/40"
                      : "bg-neutral-950/80 border-neutral-800"
                  )}
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                    Limite Oficial
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span
                      className={cn(
                        "text-3xl font-black italic tracking-tighter",
                        isSelected ? "text-[#E60012]" : week.isActive ? "text-[#E60012]" : "text-neutral-400"
                      )}
                    >
                      CAP {week.levelCap}
                    </span>
                    <span className="text-xs font-mono text-neutral-500">LVL</span>
                  </div>
                </div>

                {/* Bottom Callout / Status */}
                <div className="flex items-center justify-between text-xs font-mono uppercase pt-2 border-t border-neutral-800">
                  {week.isLocked ? (
                    <span className="flex items-center gap-1 text-neutral-600">
                      <Lock className="w-3 h-3" /> Bloqueado
                    </span>
                  ) : isSelected ? (
                    <span className="text-black font-bold flex items-center gap-1">
                      Visualizando <ChevronRight className="w-3 h-3" />
                    </span>
                  ) : (
                    <span className="text-neutral-400 hover:text-white flex items-center gap-1">
                      Ver detalhes <ChevronRight className="w-3 h-3" />
                    </span>
                  )}
                </div>

                {/* Blur & Lock Overlay for Locked weeks */}
                {week.isLocked && (
                  <div className="absolute inset-0 bg-black/75 backdrop-blur-[4px] flex flex-col items-center justify-center p-4 text-center z-10">
                    <div className="w-10 h-10 border border-neutral-700 bg-neutral-900/90 flex items-center justify-center text-neutral-400 mb-2 -skew-x-6 shadow-lg">
                      <Lock className="w-5 h-5 text-[#E60012]" />
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-300 font-bold">
                      Semana Bloqueada
                    </span>
                    <span className="text-[10px] text-neutral-500">
                      Liberação no torneio anterior
                    </span>
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
