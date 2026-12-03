'use client';

import React from 'react';
import { Lock, Trophy, Zap, ChevronRight } from 'lucide-react';
import { CobblemonWeek } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface VerticalWeekSelectorProps {
  weeks: CobblemonWeek[];
  selectedWeekNumber: number;
  onSelectWeek: (weekNumber: number) => void;
}

export function VerticalWeekSelector({
  weeks,
  selectedWeekNumber,
  onSelectWeek,
}: VerticalWeekSelectorProps) {
  return (
    <div className="space-y-2 w-full">
      <div className="flex items-center justify-between pb-2 border-b border-neutral-900 text-xs font-mono uppercase text-neutral-500">
        <span>CRONOGRAMA DE FASES</span>
        <span>SELEÇÃO</span>
      </div>

      <div className="space-y-2">
        {weeks.map((week) => {
          const isSelected = selectedWeekNumber === week.weekNumber;
          const isAccessible = week.isAccessible;

          return (
            <button
              key={week.id}
              type="button"
              disabled={!isAccessible}
              onClick={() => isAccessible && onSelectWeek(week.weekNumber)}
              className={cn(
                "relative w-full text-left p-4 border transition-all flex items-center justify-between select-none",
                // Selected state
                isSelected
                  ? "bg-[#141414] border-neutral-400 text-white shadow-sm"
                  : isAccessible
                  ? "bg-[#090909] border-neutral-800 text-neutral-300 hover:border-neutral-600 hover:bg-[#0E0E0E]"
                  : "bg-[#060606] border-neutral-900/60 text-neutral-600 cursor-not-allowed opacity-60"
              )}
            >
              {/* Minimal Red Active Indicator */}
              {isSelected && (
                <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#E60012]" />
              )}

              {/* Left Info */}
              <div className="flex items-center gap-4">
                <span
                  className={cn(
                    "font-mono text-xs font-bold px-2 py-0.5 border",
                    isSelected
                      ? "bg-white text-black border-white"
                      : week.isActive
                      ? "bg-[#E60012]/15 text-[#E60012] border-[#E60012]/30"
                      : week.isFinished
                      ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                      : "bg-neutral-900 text-neutral-600 border-neutral-800"
                  )}
                >
                  Fase {week.weekNumber.toString().padStart(2, '0')}
                </span>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm uppercase tracking-tight text-white">
                      {week.title}
                    </span>
                    {week.isActive && (
                      <span className="text-[9px] font-mono font-bold text-[#E60012] uppercase flex items-center gap-1">
                        <Zap className="w-2.5 h-2.5 fill-current" />
                        Atual
                      </span>
                    )}
                    {week.isFinished && (
                      <span className="text-[9px] font-mono text-yellow-500 uppercase flex items-center gap-1">
                        <Trophy className="w-2.5 h-2.5" />
                        Concluída
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-mono text-neutral-500 block mt-0.5">
                    {week.isLocked
                      ? "Fase bloqueada até a conclusão do ciclo anterior"
                      : `${week.rules.length} regras ativas`}
                  </span>
                </div>
              </div>

              {/* Right Level Cap Metric */}
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className="text-[10px] font-mono uppercase text-neutral-500 block">
                    Level Cap
                  </span>
                  <span
                    className={cn(
                      "text-xl font-black italic tracking-tight font-mono",
                      isSelected
                        ? "text-white"
                        : week.isActive
                        ? "text-[#E60012]"
                        : "text-neutral-500"
                    )}
                  >
                    LVL {week.levelCap}
                  </span>
                </div>

                {week.isLocked ? (
                  <Lock className="w-4 h-4 text-neutral-600" />
                ) : (
                  <ChevronRight
                    className={cn(
                      "w-4 h-4 transition-transform",
                      isSelected ? "text-white" : "text-neutral-600"
                    )}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
