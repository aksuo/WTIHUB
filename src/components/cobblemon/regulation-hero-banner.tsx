'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Check, Circle, Trophy, Zap } from 'lucide-react';
import { CobblemonWeek, PokemonTeamMember } from '@/domain/entities/cobblemon';
import { PokeApiService } from '@/infrastructure/pokemon/pokeapi-service';
import { TypeBall } from '@/components/ui/type-ball';
import { BattleSprite } from '@/components/cobblemon/battle-sprite';
import { cn } from '@/lib/utils';

interface RegulationHeroBannerProps {
  currentWeek: CobblemonWeek;
  userTeam?: PokemonTeamMember[];
}

const LEAGUE_NAMES = ['Poké Ball League', 'Great Ball League', 'Ultra Ball League', 'Master Ball League'];
const ARENA_STYLES = ['pokeball', 'greatball', 'ultraball', 'masterball'] as const;
const BALL_IMAGES = [
  '/images/balls/poke-ball.png',
  '/images/balls/great-ball.png',
  '/images/balls/ultra-ball.png',
  '/images/balls/master-ball.png',
] as const;

const LEAGUE_BACKDROPS = [
  '/images/leagues/week1-forest-bg.jpg',
  '/images/leagues/week2-electric-bg.jpg',
  '/images/leagues/week3-ultra-bg.jpg',
  '/images/leagues/week4-master-cup-bg.jpg',
] as const;

const ARENA_THEMES = {
  pokeball: {
    border: 'border-[#ef4444]/40',
    glow: 'from-[#180c12] via-[#111522] to-[#080a12]',
    accent: 'text-[#f87171]',
    statBorder: 'border-[#ef4444]/35',
    ribbon: 'linear-gradient(90deg, #ef4444 0%, #f87171 50%, #facc15 100%)',
  },
  greatball: {
    border: 'border-[#2bb8ff]/45',
    glow: 'from-[#071529] via-[#0d1f3d] to-[#080c18]',
    accent: 'text-[#38bdf8]',
    statBorder: 'border-[#2bb8ff]/40',
    ribbon: 'linear-gradient(90deg, #0ea5e9 0%, #2bb8ff 50%, #4ade80 100%)',
  },
  ultraball: {
    border: 'border-[#ff6b2b]/45',
    glow: 'from-[#1a0f0a] via-[#19141b] to-[#090b12]',
    accent: 'text-[#fb923c]',
    statBorder: 'border-[#ff6b2b]/40',
    ribbon: 'linear-gradient(90deg, #f97316 0%, #facc15 60%, #ef4444 100%)',
  },
  masterball: {
    border: 'border-[#facc15]/50',
    glow: 'from-[#120822] via-[#180d2e] to-[#070812]',
    accent: 'text-[#facc15]',
    statBorder: 'border-[#a855f7]/45',
    ribbon: 'linear-gradient(90deg, #a855f7 0%, #facc15 65%, #38bdf8 100%)',
  },
} as const;

export function RegulationHeroBanner({
  currentWeek,
  userTeam = [],
}: RegulationHeroBannerProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const leagueName = LEAGUE_NAMES[currentWeek.weekNumber - 1] ?? LEAGUE_NAMES[0];
  const arenaStyle = ARENA_STYLES[currentWeek.weekNumber - 1] ?? ARENA_STYLES[0];
  const ballImg = BALL_IMAGES[currentWeek.weekNumber - 1] ?? BALL_IMAGES[0];
  const theme = ARENA_THEMES[arenaStyle];
  const regionName = currentWeek.title.split('—')[0]?.trim() || currentWeek.title;
  const backdrop =
    LEAGUE_BACKDROPS[currentWeek.weekNumber - 1] ?? LEAGUE_BACKDROPS[0];

  return (
    <section
      className={cn(
        'relative min-h-[400px] w-full overflow-hidden rounded-2xl border-2 bg-[#070a14] shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:min-h-[450px]',
        theme.border
      )}
    >
      {/* Background Voxel Stadium */}
      <div className="absolute inset-0">
        <Image
          src={backdrop}
          alt={leagueName}
          fill
          priority
          className="object-cover object-center opacity-40"
        />
        <div className={cn('absolute inset-0 bg-gradient-to-r opacity-90', theme.glow)} />
        <div className="voxel-grid-overlay absolute inset-0 opacity-30" />
      </div>

      {/* Watermark Week Number */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 right-8 font-display text-[220px] font-bold leading-none text-white/[0.03] sm:text-[320px]"
      >
        0{currentWeek.weekNumber}
      </span>

      {/* Top Strip */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/30 px-6 py-4 backdrop-blur-sm sm:px-8">
        <div className="flex items-center gap-3">
          <Image
            src={ballImg}
            alt={leagueName}
            width={28}
            height={28}
            className="h-7 w-7 object-contain [image-rendering:pixelated]"
          />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-slate-300">
            KANTO // SEMANA {String(currentWeek.weekNumber).padStart(2, '0')}
          </span>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider',
            currentWeek.isActive
              ? 'border-[#4ade80]/50 bg-[#4ade80]/15 text-[#4ade80]'
              : currentWeek.isFinished
                ? 'border-[#facc15]/50 bg-[#facc15]/15 text-[#fde047]'
                : 'border-white/20 bg-black/40 text-slate-300'
          )}
        >
          {currentWeek.isActive ? (
            <Circle className="h-2 w-2 fill-current animate-pulse" />
          ) : currentWeek.isFinished ? (
            <Trophy className="h-3.5 w-3.5" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          {currentWeek.isActive ? 'Ao vivo' : currentWeek.isFinished ? 'Concluída' : 'Bloqueada'}
        </span>
      </div>

      {/* Main Arena Copy */}
      <div className="relative z-20 max-w-xl px-6 pb-20 pt-8 sm:px-8 sm:pt-10">
        <span className={cn('font-mono text-xs font-bold uppercase tracking-[0.2em]', theme.accent)}>
          {regionName} · Level Cap {currentWeek.levelCap}
        </span>
        <h1 className="pixel-heading mt-2 text-4xl uppercase leading-none text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.6)] sm:text-6xl">
          {leagueName}
        </h1>
        <p className="mt-3 text-sm text-slate-300">
          Esquadrão confirmado para os confrontos desta etapa da Copa Cobblemon.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className={cn('rounded-xl border bg-[#070a14]/80 px-4 py-3 backdrop-blur-md', theme.statBorder)}>
            <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Cap de Nível
            </span>
            <span className={cn('font-mono text-3xl font-black', theme.accent)}>
              {currentWeek.levelCap}
            </span>
          </div>

          <div className="rounded-xl border border-white/15 bg-[#070a14]/80 px-4 py-3 backdrop-blur-md">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Formato
            </span>
            <span className="font-display text-lg font-bold uppercase text-white">
              Singles 6v6
            </span>
          </div>
        </div>
      </div>

      {/* Battle Squad Sprites Anchored to Arena Floor */}
      <div className="pointer-events-none absolute bottom-3 right-0 z-10 flex max-w-full items-end justify-end gap-0 px-3 sm:right-6 sm:gap-2">
        {userTeam.length > 0 ? (
          userTeam.map((member, index) => {
            const types = PokeApiService.getTypesForSpecies(member.species);
            const isHovered = hoveredIdx === index;

            return (
              <div
                key={`${member.species}-${index}`}
                onMouseEnter={() => setHoveredIdx(index)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="group/poke pointer-events-auto relative flex cursor-pointer flex-col items-center"
              >
                {/* Hover Tooltip */}
                <div className="pointer-events-none absolute -top-12 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-lg border border-white/20 bg-[#070911]/95 px-3 py-1.5 text-xs text-white opacity-0 shadow-xl backdrop-blur-md transition-opacity group-hover/poke:opacity-100">
                  <div className="flex items-center gap-1">
                    {types.map((type) => (
                      <TypeBall key={type} type={type} size="sm" />
                    ))}
                  </div>
                  <span className="font-bold">{member.nickname || member.species}</span>
                  <span className="font-mono text-slate-400">L{member.level}</span>
                </div>

                <BattleSprite
                  pokemon={member}
                  facing="back"
                  animated
                  className={cn(
                    'relative h-28 w-24 transition-transform duration-200 sm:h-36 sm:w-32',
                    isHovered && '-translate-y-2 scale-105',
                    currentWeek.isLocked && 'opacity-40'
                  )}
                />
              </div>
            );
          })
        ) : (
          <div className="mb-4 mr-4 flex items-center gap-2 rounded-xl border border-white/15 bg-black/75 px-4 py-2.5 font-mono text-xs text-slate-300 backdrop-blur-md">
            <Zap className="h-3.5 w-3.5 text-[#2bb8ff]" />
            Nenhum Pokémon cadastrado nesta semana ainda.
          </div>
        )}
      </div>

      {/* Bottom Energy Ribbon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-30 h-2"
        style={{ background: theme.ribbon }}
      />
    </section>
  );
}
