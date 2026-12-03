'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Radio, Zap, Shield, Sparkles } from 'lucide-react';
import { CobblemonWeek } from '@/domain/entities/cobblemon';
import { LevelCapBadge } from './level-cap-badge';

interface SeasonBannerProps {
  currentWeek: CobblemonWeek;
}

export function SeasonBanner({ currentWeek }: SeasonBannerProps) {
  return (
    <div className="relative w-full my-6 overflow-visible select-none">
      {/* Background Asymmetric Slashes & Color Blocks */}
      <div className="absolute -inset-4 bg-[#E60012] -skew-y-2 translate-y-3 z-0 border-4 border-black" />
      <div className="absolute inset-0 bg-[#000000] p5-halftone opacity-40 z-0" />

      {/* Main Container with Heavy Border and Jagged Geometry */}
      <div className="relative z-10 bg-[#080808] border-4 border-white p-6 md:p-10 p5-shadow-black">
        {/* Top Hazard Tape Ribbon crossing across */}
        <div className="p5-hazard-tape h-4 -mx-6 md:-mx-10 -mt-6 md:-mt-10 mb-6 border-b-4 border-white" />

        {/* Content Grid: Broken Asymmetry */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Left Column: Aggressive Typography & Slogans */}
          <div className="space-y-4 max-w-2xl">
            {/* Tag Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-white text-black font-black text-xs px-3 py-1 -skew-x-12 uppercase tracking-wider border border-black shadow-[2px_2px_0px_#E60012]">
                WTI COBBLEMON // SEASON 01
              </span>
              <span className="bg-[#E60012] text-white font-mono text-xs font-black px-3 py-1 -skew-x-12 uppercase flex items-center gap-1.5 border border-white">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                FASE ATIVA AGORA
              </span>
              <span className="bg-neutral-900 text-neutral-400 font-mono text-xs font-bold px-2 py-1 uppercase border border-neutral-800">
                6 TREINADORES
              </span>
            </div>

            {/* Oversized Comic Title */}
            <div className="relative">
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black italic uppercase tracking-tighter text-white leading-none -rotate-1">
                SEMANA {currentWeek.weekNumber.toString().padStart(2, '0')}: <br />
                <span className="text-[#E60012] bg-white px-2 text-black inline-block mt-2 -skew-x-6 p5-shadow-red">
                  {currentWeek.title}
                </span>
              </h1>
            </div>

            {/* Persona Stylized Dialogue Bubble */}
            <div className="relative bg-[#111111] border-2 border-neutral-700 p-4 -skew-x-3 text-sm md:text-base text-neutral-300 font-normal leading-relaxed mt-4">
              <div className="absolute -top-3 left-6 bg-[#E60012] text-white font-mono text-[9px] font-black uppercase px-2 py-0.5">
                DIRETRIZ DA SEMANA
              </div>
              <p>
                A progressão de nível é semanal e independente das etapas de itens. Os campeonatos
                usam batalhas singles 6v6; consulte a agenda publicada pela organização.
              </p>
            </div>
          </div>

          {/* Right Column: Giant Level Cap Badge breaking layout */}
          <div className="flex flex-col items-center lg:items-end justify-center shrink-0 lg:-mr-4">
            <LevelCapBadge cap={currentWeek.levelCap} isHero />
          </div>
        </div>

        {/* Bottom Hazard Bar */}
        <div className="p5-hazard-tape h-2 -mx-6 md:-mx-10 -mb-6 md:-mb-10 mt-8 border-t-2 border-white" />
      </div>

      {/* Floating Rotated Calling Card Banner */}
      <div className="hidden sm:block absolute -bottom-5 -left-2 z-20 bg-black text-white border-2 border-[#E60012] px-4 py-1.5 font-mono text-xs font-black uppercase -rotate-3 p5-shadow-red">
        ⚡ FORMATO SINGLES 6v6
      </div>
    </div>
  );
}
