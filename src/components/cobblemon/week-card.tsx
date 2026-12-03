'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Trophy, Zap, ShieldAlert, AlertTriangle, Eye } from 'lucide-react';
import { CobblemonWeek } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface WeekCardProps {
  week: CobblemonWeek;
  isSelected: boolean;
  onSelect: (weekNumber: number) => void;
  offsetStyle?: string; // para quebrar simetria propositalmente
}

export function WeekCard({ week, isSelected, onSelect, offsetStyle }: WeekCardProps) {
  const isClickable = week.isAccessible;

  return (
    <div className={cn("relative group select-none", offsetStyle)}>
      {/* 1. SEPARATE TREATMENT FOR ACTIVE WEEK (Aggressive Asymmetry & Presence) */}
      {week.isActive && (
        <motion.div
          whileHover={{ scale: 1.03, rotate: 1 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(week.weekNumber)}
          className="relative cursor-pointer"
        >
          {/* Jagged red solid shadow block */}
          <div className="absolute inset-0 bg-[#E60012] translate-x-3 translate-y-3 -skew-x-6 border-2 border-black" />

          {/* Main Card */}
          <div
            className={cn(
              "relative bg-white text-black border-4 border-black p-6 -skew-x-6 transition-all p5-shadow-black",
              isSelected && "ring-4 ring-[#E60012] ring-offset-4 ring-offset-black"
            )}
          >
            {/* Top Tape */}
            <div className="p5-hazard-tape h-3 -mx-6 -mt-6 mb-4 border-b-2 border-black" />

            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="bg-black text-white font-mono text-xs font-black uppercase px-2 py-0.5 -skew-x-12">
                WEEK 0{week.weekNumber}
              </span>
              <span className="bg-[#E60012] text-white font-mono text-[10px] font-black uppercase px-2 py-0.5 animate-pulse flex items-center gap-1">
                <Zap className="w-3 h-3 fill-current" />
                FASE ATUAL
              </span>
            </div>

            <h3 className="text-2xl font-black italic uppercase tracking-tighter leading-tight mb-4">
              {week.title}
            </h3>

            {/* Level Cap Big Stamp */}
            <div className="bg-black text-white p-3 border-2 border-black flex items-baseline justify-between -skew-x-3 my-3">
              <span className="text-[10px] font-mono uppercase text-neutral-400">
                CAP OFICIAL:
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black italic text-[#E60012]">
                  LVL {week.levelCap}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t-2 border-black flex items-center justify-between text-xs font-mono font-bold uppercase">
              <span>{week.rules.length} REGRAS VIGENTES</span>
              <span className="text-[#E60012] flex items-center gap-1">
                INSPECIONAR →
              </span>
            </div>
          </div>

          {/* Persona "TARGET ENGAGED" Reticle Stamp */}
          <div className="absolute -top-3 -right-3 bg-[#E60012] text-white font-mono text-[9px] font-black uppercase px-2 py-1 rotate-12 border-2 border-white shadow-md">
            ● LIVE TARGET
          </div>
        </motion.div>
      )}

      {/* 2. TREATMENT FOR FINISHED WEEK (Trophy / Archive Stamp) */}
      {week.isFinished && (
        <motion.div
          whileHover={{ scale: 1.02, rotate: -1 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(week.weekNumber)}
          className="relative cursor-pointer"
        >
          {/* Shadow offset */}
          <div className="absolute inset-0 bg-[#ffd000] translate-x-2 translate-y-2 -skew-x-3 border-2 border-black opacity-80" />

          <div
            className={cn(
              "relative bg-[#0d0d0d] text-white border-2 border-neutral-600 p-5 -skew-x-3 transition-all",
              isSelected ? "border-white bg-[#161616] p5-shadow-white" : "hover:border-[#ffd000]"
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="bg-neutral-800 text-neutral-300 font-mono text-xs font-bold uppercase px-2 py-0.5">
                WEEK 0{week.weekNumber}
              </span>
              <span className="text-[#ffd000] font-mono text-[10px] font-bold uppercase flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                CONCLUÍDO
              </span>
            </div>

            <h3 className="text-xl font-black italic uppercase tracking-tight text-neutral-200 line-clamp-1 mb-3">
              {week.title}
            </h3>

            <div className="bg-black/80 border border-neutral-800 p-2.5 flex items-baseline justify-between mb-3">
              <span className="text-[10px] font-mono text-neutral-500 uppercase">CAP ANTERIOR:</span>
              <span className="text-xl font-black italic text-neutral-300">LVL {week.levelCap}</span>
            </div>

            <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs font-mono text-neutral-400">
              <span>PODIUM & REVIEWS</span>
              <span className="text-[#ffd000] font-bold">VER RESULTADOS →</span>
            </div>

            {/* Rotated Trophy Stamp */}
            <div className="absolute -bottom-2 -right-2 bg-[#ffd000] text-black font-black font-mono text-[9px] uppercase px-2 py-0.5 -rotate-6 border border-black shadow">
              ARCHIVED
            </div>
          </div>
        </motion.div>
      )}

      {/* 3. TREATMENT FOR LOCKED WEEKS (Caution Tape / Top Secret / Classified Motif) */}
      {week.isLocked && (
        <div className="relative">
          {/* Dark textured container */}
          <div className="relative bg-[#050505] text-neutral-500 border-2 border-neutral-800 p-5 -skew-x-2 overflow-hidden opacity-85">
            {/* Caution Police Tape crossing diagonally across the entire card */}
            <div className="absolute top-1/2 -left-6 -right-6 h-8 p5-hazard-tape -rotate-12 border-y-2 border-black flex items-center justify-center shadow-2xl z-20 pointer-events-none">
              <span className="bg-black text-[#E60012] font-mono text-[10px] font-black uppercase px-3 py-0.5 tracking-widest border border-[#E60012]">
                RESTRICTED // LOCKED
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 mb-2 relative z-10">
              <span className="bg-neutral-900 text-neutral-600 font-mono text-xs font-bold uppercase px-2 py-0.5">
                WEEK 0{week.weekNumber}
              </span>
              <span className="text-neutral-600 font-mono text-[10px] uppercase flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#E60012]" />
                SEALED
              </span>
            </div>

            <h3 className="text-xl font-black italic uppercase tracking-tight text-neutral-600 mb-3 relative z-10">
              {week.title}
            </h3>

            <div className="bg-neutral-950 p-2.5 border border-neutral-900 flex items-baseline justify-between mb-3 relative z-10">
              <span className="text-[10px] font-mono text-neutral-700 uppercase">CAP ESTIMADO:</span>
              <span className="text-xl font-black italic text-neutral-700">LVL {week.levelCap}</span>
            </div>

            <div className="pt-2 border-t border-neutral-900 text-[10px] font-mono text-neutral-700 uppercase flex items-center justify-between relative z-10">
              <span>AGUARDANDO FASE ANTERIOR</span>
              <span>LOCKED</span>
            </div>

            {/* Red Stencil Stamp */}
            <div className="absolute top-3 right-3 border-2 border-red-900/60 text-red-700 font-black font-mono text-[9px] uppercase px-1.5 py-0.5 rotate-12 pointer-events-none">
              CONFIDENTIAL
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
