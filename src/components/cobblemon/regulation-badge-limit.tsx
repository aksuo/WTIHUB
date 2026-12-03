'use client';

import React from 'react';
import { Award, ShieldAlert, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RegulationBadgeLimitProps {
  weekNumber: number;
}

const BADGE_CONFIG_BY_WEEK: Record<
  number,
  {
    maxBadges: number;
    description: string;
    allowedBadges: { name: string; city: string; iconColor: string }[];
  }
> = {
  1: {
    maxBadges: 1,
    description: 'Apenas a Insígnia da Rocha é válida. Treinadores com 2 ou mais estão desqualificados.',
    allowedBadges: [{ name: 'Insígnia da Rocha', city: 'Pewter Gym', iconColor: '#AFA981' }],
  },
  2: {
    maxBadges: 2,
    description: 'Máximo de 2 Insígnias de Ginásio permitidas para inscrição nesta Regulation.',
    allowedBadges: [
      { name: 'Insígnia da Rocha', city: 'Pewter Gym', iconColor: '#AFA981' },
      { name: 'Insígnia da Cascata', city: 'Cerulean Gym', iconColor: '#6890F0' },
    ],
  },
  3: {
    maxBadges: 4,
    description: 'Até 4 Insígnias permitidas. Desbloqueio das rotas centrais de Kanto/Johto.',
    allowedBadges: [
      { name: 'Insígnia da Rocha', city: 'Pewter Gym', iconColor: '#AFA981' },
      { name: 'Insígnia da Cascata', city: 'Cerulean Gym', iconColor: '#6890F0' },
      { name: 'Insígnia do Trovão', city: 'Vermilion Gym', iconColor: '#F8D030' },
      { name: 'Insígnia do Arco-Íris', city: 'Celadon Gym', iconColor: '#78C850' },
    ],
  },
  4: {
    maxBadges: 8,
    description: 'Clímax da Taça WTI. Todas as 8 Insígnias oficiais necessárias para a grande final.',
    allowedBadges: [
      { name: 'Todas as 8 Insígnias de Ginásio', city: 'Liga Pokémon', iconColor: '#FFD700' },
    ],
  },
};

export function RegulationBadgeLimit({ weekNumber }: RegulationBadgeLimitProps) {
  const config = BADGE_CONFIG_BY_WEEK[weekNumber] || BADGE_CONFIG_BY_WEEK[2];

  return (
    <div className="p-4 sm:p-5 border border-neutral-800 bg-[#080808] space-y-3 select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-900">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-yellow-500" />
          <h4 className="text-sm font-bold uppercase tracking-tight text-white">
            LIMITE DE INSÍGNIAS DA REGULATION
          </h4>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-neutral-400 uppercase">Teto Máximo:</span>
          <span className="bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 font-mono text-xs font-black px-2 py-0.5">
            {config.maxBadges} {config.maxBadges === 1 ? 'INSÍGNIA' : 'INSÍGNIAS'} MÁX
          </span>
        </div>
      </div>

      <p className="text-xs font-mono text-neutral-400">
        {config.description}
      </p>

      {/* Lista de Insígnias Permitidas */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {config.allowedBadges.map((badge, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 bg-black border border-neutral-800 px-3 py-1.5 text-xs font-mono"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
              style={{ backgroundColor: badge.iconColor }}
            />
            <span className="text-white font-bold">{badge.name}</span>
            <span className="text-neutral-500 text-[10px]">({badge.city})</span>
          </div>
        ))}
      </div>
    </div>
  );
}
