'use client';

import { useState } from 'react';
import Image from 'next/image';
import { PokemonTeamMember } from '@/domain/entities/cobblemon';
import { PokeApiService } from '@/infrastructure/pokemon/pokeapi-service';
import { cn } from '@/lib/utils';

interface BattleSpriteProps {
  pokemon: PokemonTeamMember;
  className?: string;
  facing?: 'front' | 'back';
  mirror?: boolean;
  animated?: boolean;
}

export function BattleSprite({
  pokemon,
  className = '',
  facing = 'front',
  mirror = false,
  animated = true,
}: BattleSpriteProps) {
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  const animatedSrc =
    facing === 'back'
      ? PokeApiService.getGen5AnimatedBackGif(pokemon.species, pokemon.isShiny)
      : PokeApiService.getGen5AnimatedFrontGif(pokemon.species, pokemon.isShiny);

  const staticSrc = PokeApiService.getPixelSprite(pokemon.species, {
    back: facing === 'back',
    shiny: pokemon.isShiny,
  });

  const src = animated && !useStaticFallback ? animatedSrc : staticSrc;

  return (
    <div
      className={cn('relative shrink-0 select-none', className)}
      role="img"
      aria-label={`${pokemon.nickname || pokemon.species}, nível ${pokemon.level}`}
    >
      <Image
        src={src}
        alt={pokemon.nickname || pokemon.species}
        fill
        sizes="120px"
        onError={() => {
          if (!useStaticFallback) setUseStaticFallback(true);
        }}
        className={cn(
          'battle-sprite object-contain object-bottom',
          mirror && '-scale-x-100'
        )}
        unoptimized
      />
    </div>
  );
}
