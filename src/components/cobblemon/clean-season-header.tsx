'use client';

import React from 'react';
import { ShieldAlert, Zap } from 'lucide-react';
import { CobblemonWeek } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface CleanSeasonHeaderProps {
  currentWeek: CobblemonWeek;
}

export function CleanSeasonHeader({ currentWeek }: CleanSeasonHeaderProps) {
  return (
    <div className="p-6 md:p-8 border border-neutral-800 bg-[#080808] flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div className="space-y-3 max-w-2xl">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E60012]" />
          <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
            WTI COBBLEMON // TEMPORADA 01
          </span>
          <span className="text-[10px] font-mono text-neutral-600">
            • FASE {currentWeek.weekNumber.toString().padStart(2, '0')}
          </span>
        </div>

        <h1 className="text-3xl md:text-5xl font-black uppercase italic tracking-tight text-white leading-tight">
          {currentWeek.title}
        </h1>

        <p className="text-sm text-neutral-400 font-normal leading-relaxed">
          Campeonatos em batalhas singles 6v6. Consulte o cap semanal e as regras do evento
          antes de confirmar sua equipe.
        </p>
      </div>

      {/* Clean Level Cap Block */}
      <div className="p-5 border border-neutral-800 bg-[#0C0C0C] shrink-0 text-center md:text-right min-w-[180px]">
        <span className="text-[10px] font-mono uppercase text-neutral-500 tracking-wider block">
          LEVEL CAP MÁXIMO
        </span>
        <div className="text-4xl md:text-5xl font-black italic tracking-tighter text-white">
          LVL <span className="text-[#E60012]">{currentWeek.levelCap}</span>
        </div>
        <span className="text-[9px] font-mono text-neutral-500 uppercase block mt-1">
          Pokémon acima desqualificado
        </span>
      </div>
    </div>
  );
}
