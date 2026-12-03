'use client';

import React from 'react';
import { Calendar, Trophy } from 'lucide-react';

interface RegulationCountdownProps {
  weekNumber: number;
  isFinished?: boolean;
}

export function RegulationCountdown({ weekNumber, isFinished = false }: RegulationCountdownProps) {
  if (isFinished) {
    return (
      <div className="p-4 border border-yellow-500/40 bg-yellow-950/15 flex items-center justify-between text-xs font-mono select-none">
        <div className="flex items-center gap-2 text-yellow-400 font-bold">
          <Trophy className="w-4 h-4 text-yellow-500" />
          <span>TORNEIO DA REGULATION {weekNumber.toString().padStart(2, '0')} CONCLUÍDO</span>
        </div>
        <span className="text-neutral-400">Resultados registrados no Hall da Fama</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 border border-neutral-800 bg-[#090909] flex flex-col md:flex-row md:items-center justify-between gap-4 select-none">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00FF66] animate-ping" />
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#00FF66] font-bold">
            REGULATION {weekNumber.toString().padStart(2, '0')} // EM ANDAMENTO
          </span>
        </div>
        <h4 className="text-base sm:text-lg font-black uppercase italic tracking-tight text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#E60012]" />
          <span>CAMPEONATO DA SEMANA {weekNumber.toString().padStart(2, '0')}</span>
        </h4>
        <p className="text-xs font-mono text-neutral-400">
          Batalhas singles 6v6 • Agenda e confrontos serão publicados pela organização.
        </p>
      </div>
    </div>
  );
}
