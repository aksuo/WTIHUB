'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Lock, Trophy, Zap, Eye, RotateCw } from 'lucide-react';
import { CobblemonWeek, PokemonTeamMember } from '@/domain/entities/cobblemon';
import { PokeApiService } from '@/infrastructure/pokemon/pokeapi-service';
import { cn } from '@/lib/utils';

interface HorizontalWeekBannerProps {
  week: CobblemonWeek;
  isSelected: boolean;
  onSelect: (weekNumber: number) => void;
  userTeam?: PokemonTeamMember[];
}

const WEEK_ARENA_BACKGROUNDS: Record<number, string> = {
  1: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1600&q=80',
  2: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1600&q=80',
  3: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1600&q=80',
  4: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1600&q=80',
};

export function HorizontalWeekBanner({
  week,
  isSelected,
  onSelect,
  userTeam = [],
}: HorizontalWeekBannerProps) {
  const isAccessible = week.isAccessible;
  const bgUrl = WEEK_ARENA_BACKGROUNDS[week.weekNumber] || WEEK_ARENA_BACKGROUNDS[2];
  const [useBackSprites, setUseBackSprites] = useState(true); // Default to awesome back sprite battle stance

  const displayTeam = userTeam.length > 0 ? userTeam : [];

  return (
    <div
      onClick={() => isAccessible && onSelect(week.weekNumber)}
      className={cn(
        "relative w-full h-48 sm:h-56 border transition-all overflow-hidden select-none",
        isAccessible ? "cursor-pointer" : "cursor-not-allowed opacity-65",
        isSelected
          ? "border-neutral-200 bg-[#0E0E0E] shadow-2xl"
          : isAccessible
          ? "border-neutral-800/90 bg-[#070707] hover:border-neutral-600 hover:bg-[#0B0B0B]"
          : "border-neutral-900 bg-[#050505]"
      )}
    >
      {/* Indicador Minimalista Lateral de Seleção */}
      {isSelected && (
        <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-[#E60012] z-30" />
      )}

      {/* 1. CINEMATIC ARENA BACKGROUND */}
      <div className="absolute inset-0 z-0">
        <Image
          src={bgUrl}
          alt={week.title}
          fill
          className={cn(
            "object-cover transition-transform duration-700",
            isSelected ? "scale-105 opacity-30 filter contrast-125" : "opacity-15 filter contrast-125 hover:opacity-25"
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#000000] via-[#050505]/95 to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#000000] via-transparent to-transparent" />
      </div>

      {/* 2. TEXT & METRICS */}
      <div className="relative z-10 p-5 sm:p-6 h-full flex flex-col justify-between max-w-xl">
        <div className="space-y-2">
          {/* Tag Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "font-mono text-[11px] font-black px-2 py-0.5 border uppercase",
                week.isActive
                  ? "bg-[#E60012] text-white border-[#E60012]"
                  : week.isFinished
                  ? "bg-yellow-500/20 text-yellow-500 border-yellow-500/40"
                  : "bg-neutral-900 text-neutral-500 border-neutral-800"
              )}
            >
              Semana {week.weekNumber.toString().padStart(2, '0')}
            </span>

            {week.isActive && (
              <span className="text-[10px] font-mono text-[#00FF66] font-bold uppercase flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00FF66] animate-ping" />
                Fase Ativa
              </span>
            )}
            {week.isFinished && (
              <span className="text-[10px] font-mono text-yellow-500 uppercase flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                Torneio Concluído
              </span>
            )}
            {week.isLocked && (
              <span className="text-[10px] font-mono text-neutral-500 uppercase flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#E60012]" />
                Bloqueado
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-2xl sm:text-3xl font-black uppercase italic tracking-tight text-white leading-tight">
            {week.title}
          </h3>

          <span className="text-xs font-mono text-neutral-400 block">
            {week.rules.length} regras • Singles 6v6
          </span>
        </div>

        {/* Level Cap Badge & Perspective Toggle */}
        <div className="flex items-center gap-4 pt-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] font-mono uppercase text-neutral-500">
              Teto Oficial:
            </span>
            <span className={cn(
              "text-2xl font-black italic tracking-tight font-mono",
              week.isActive ? "text-[#E60012]" : "text-white"
            )}>
              LVL {week.levelCap}
            </span>
          </div>

          {/* Toggle Front / Back Sprites */}
          {displayTeam.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setUseBackSprites(!useBackSprites);
              }}
              className="px-2 py-0.5 bg-black/80 hover:bg-[#1a1a1a] border border-neutral-800 text-[10px] font-mono text-neutral-400 hover:text-white transition-colors flex items-center gap-1"
              title="Alternar entre visão frontal e visão de batalha pelas costas"
            >
              <RotateCw className="w-2.5 h-2.5" />
              <span>{useBackSprites ? 'Costas (Batalha)' : 'Frente'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. POKÉMON SQUAD IN PIXEL ART (Emergindo da base do estádio em posição de batalha) */}
      <div className="absolute right-4 sm:right-8 bottom-0 z-20 flex items-end gap-1.5 sm:gap-3 pointer-events-none">
        {displayTeam.length > 0 ? (
          displayTeam.map((member, idx) => {
            const pixelSprite = PokeApiService.getPixelSprite(member.species, {
              back: useBackSprites,
              shiny: member.isShiny,
            });

            return (
              <div
                key={idx}
                className="relative group/poke flex flex-col items-center pointer-events-auto"
                title={`${member.nickname || member.species} (LVL ${member.level}) ${member.isShiny ? '★ SHINY' : ''}`}
              >
                {/* Tooltip no hover com suporte a apelido e shiny */}
                <div className="opacity-0 group-hover/poke:opacity-100 transition-opacity absolute -top-9 bg-black/95 border border-neutral-700 px-2.5 py-1 text-[9px] font-mono text-white whitespace-nowrap z-30 pointer-events-none shadow-xl flex items-center gap-1">
                  {member.isShiny && <span className="text-yellow-400 font-bold">★</span>}
                  <span className="font-bold">{member.nickname || member.species}</span>
                  <span className="text-neutral-400">L{member.level}</span>
                  {member.gender && member.gender !== 'N' && (
                    <span className={member.gender === 'M' ? 'text-blue-400' : 'text-pink-400'}>
                      {member.gender === 'M' ? '♂' : '♀'}
                    </span>
                  )}
                </div>

                {/* Sprite Pixel Art emergindo da metade pra cima */}
                <div className="relative w-16 h-20 sm:w-22 sm:h-26 translate-y-3 sm:translate-y-4 filter drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)] hover:translate-y-1 transition-transform">
                  <Image
                    src={pixelSprite}
                    alt={member.species}
                    fill
                    className={cn(
                      "object-contain object-bottom",
                      week.isLocked && "grayscale opacity-40"
                    )}
                    style={{ imageRendering: 'pixelated' }}
                    unoptimized
                  />
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-[11px] font-mono text-neutral-600 uppercase pr-4 pb-4">
            {week.isLocked ? "Fase Bloqueada" : "Monte sua equipe no Team Planner"}
          </div>
        )}
      </div>

      {/* Chão da Arena */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-neutral-800 via-neutral-700 to-transparent z-10" />
    </div>
  );
}
