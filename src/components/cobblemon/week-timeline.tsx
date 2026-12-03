'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CobblemonWeek } from '@/domain/entities/cobblemon';
import { WeekCard } from './week-card';
import { Flame, Compass } from 'lucide-react';

interface WeekTimelineProps {
  weeks: CobblemonWeek[];
  selectedWeekNumber: number;
  onSelectWeek: (weekNumber: number) => void;
}

export function WeekTimeline({
  weeks,
  selectedWeekNumber,
  onSelectWeek,
}: WeekTimelineProps) {
  // Staggered asymmetrical displacements for each week to break grid symmetry
  const offsetStyles = [
    'lg:-rotate-2 lg:translate-y-2',           // Week 1 (Archive)
    'lg:rotate-1 lg:scale-105 lg:-translate-y-4 z-20', // Week 2 (Active - dominates space)
    'lg:-rotate-1 lg:translate-y-6',           // Week 3 (Locked - staggered down)
    'lg:rotate-2 lg:translate-y-1',            // Week 4 (Finals - tilted)
  ];

  return (
    <div className="relative w-full my-8">
      {/* Section Header with Comic Edge */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-3 border-b-4 border-white">
        <div className="flex items-center gap-3">
          <div className="w-4 h-10 bg-[#E60012] -skew-x-12" />
          <div>
            <span className="text-[10px] font-mono font-black uppercase text-[#E60012] tracking-widest block">
              // TIMELINE CRONOGRAMA
            </span>
            <h2 className="text-3xl font-black uppercase italic tracking-tighter text-white">
              PROGRESSÃO DE FASES & CAPS
            </h2>
          </div>
        </div>

        <div className="bg-[#111] border border-neutral-800 px-3 py-1 -skew-x-6 text-xs font-mono text-neutral-400">
          STATUS: <span className="text-white font-bold">SEMANA 02 EM ANDAMENTO</span>
        </div>
      </div>

      {/* Irregular Asymmetric Staggered Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
        {weeks.map((week, idx) => (
          <WeekCard
            key={week.id}
            week={week}
            isSelected={selectedWeekNumber === week.weekNumber}
            onSelect={onSelectWeek}
            offsetStyle={offsetStyles[idx % offsetStyles.length]}
          />
        ))}
      </div>

      {/* Persona Comic Graphic Footer Marker */}
      <div className="mt-8 flex items-center justify-between text-[10px] font-mono text-neutral-500 uppercase tracking-widest pt-3 border-t border-neutral-900">
        <span>◄ FASE 01: INICIAL</span>
        <span className="text-[#E60012] font-black">● CICLO ATUAL: FASE 02 (LVL 40)</span>
        <span>FASE 04: CLÍMAX ►</span>
      </div>
    </div>
  );
}
