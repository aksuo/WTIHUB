'use client';

import Image from 'next/image';
import { Crown, Trophy, Users } from 'lucide-react';
import { CobblemonPlayer, CobblemonResult } from '@/domain/entities/cobblemon';
import { PokeApiService } from '@/infrastructure/pokemon/pokeapi-service';
import { TypeBall } from '@/components/ui/type-ball';

interface CleanRosterProps {
  players: CobblemonPlayer[];
  results?: CobblemonResult[];
  isFinished?: boolean;
  levelCap: number;
}

export function CleanRoster({
  players,
  results = [],
  isFinished = false,
  levelCap,
}: CleanRosterProps) {
  if (isFinished && results.length === 0 && players.length === 0) {
    return (
      <section className="space-y-3 border-t border-white/10 pt-7">
        <h2 className="pixel-heading text-2xl text-white">Resultados</h2>
        <p className="rounded-xl border border-dashed border-white/15 bg-[#0d111d] px-5 py-6 text-sm text-slate-400">
          Ainda não há resultados registrados para esta semana.
        </p>
      </section>
    );
  }

  if (isFinished && results.length > 0) {
    const championResult = results.find((result) => result.position === 1);
    const champion = championResult?.player;

    return (
      <section className="space-y-5 border-t border-white/10 pt-7">
        <div className="flex items-center gap-2.5">
          <Trophy className="h-5 w-5 text-[#facc15]" />
          <h2 className="pixel-heading text-2xl text-white">Campeão da semana</h2>
        </div>

        {champion && (
          <article className="rounded-2xl border border-[#facc15]/35 bg-gradient-to-br from-[#17130a] to-[#0d111d] p-5 shadow-lg sm:p-7">
            <div className="flex flex-col justify-between gap-4 border-b border-[#facc15]/20 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#facc15]">
                  <Crown className="h-4 w-4" />
                  <span>Campeão da Liga · Cap {levelCap}</span>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-white">
                  {champion.profile?.displayName ?? 'Treinador'}
                </h3>
                {champion.profile?.username && (
                  <p className="font-mono text-xs text-slate-400">@{champion.profile.username}</p>
                )}
              </div>
              <div className="rounded-xl border border-[#facc15]/25 bg-black/40 px-5 py-3 sm:text-right">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Pontos
                </span>
                <span className="font-mono text-2xl font-black text-[#facc15]">
                  {championResult?.pointsEarned ?? 0}
                </span>
              </div>
            </div>

            {champion.team.length > 0 && (
              <div className="pt-5">
                <h4 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
                  Time do campeão
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {champion.team.map((pokemon, index) => (
                    <PokemonCard key={`${pokemon.species}-${index}`} pokemon={pokemon} featured />
                  ))}
                </div>
              </div>
            )}
          </article>
        )}

        {results.some((result) => result.position > 1) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {results
              .filter((result) => result.position > 1)
              .map((result) => (
                <article
                  key={result.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0d111d] p-4"
                >
                  <div>
                    <p className="font-bold text-white">
                      #{result.position} {result.player?.profile?.displayName ?? 'Treinador'}
                    </p>
                    {result.notes && <p className="text-sm text-slate-400">{result.notes}</p>}
                  </div>
                  <span className="font-mono font-black text-[#2bb8ff]">+{result.pointsEarned}</span>
                </article>
              ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-5 border-t border-white/10 pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-[#2bb8ff]" />
          <h2 className="pixel-heading text-2xl text-white">Treinadores</h2>
        </div>
        <span className="rounded-lg border border-white/10 bg-[#0d111d] px-3 py-1 font-mono text-xs font-bold text-slate-300">
          {players.length}/6 inscritos
        </span>
      </div>

      {players.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d111d] px-5 py-10 text-center">
          <p className="font-display text-base font-bold uppercase text-white">
            Nenhum treinador inscrito ainda
          </p>
          <p className="mt-1 text-sm text-slate-400">
            As equipes aparecerão aqui assim que os jogadores confirmarem a inscrição.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {players.map((player) => (
            <article
              key={player.id}
              className="rounded-2xl border border-white/10 bg-[#0d111d] p-5 shadow-sm transition hover:border-white/20"
            >
              <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base font-bold uppercase text-white">
                    {player.profile?.displayName ?? 'Treinador'}
                  </h3>
                  {player.profile?.username && (
                    <p className="truncate font-mono text-xs text-slate-400">
                      @{player.profile.username}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-lg border border-[#4ade80]/30 bg-[#4ade80]/10 px-2.5 py-1 font-mono text-xs font-black text-[#4ade80]">
                  {player.points} pts
                </span>
              </div>

              {player.team.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-sm text-slate-400">
                  Time ainda não cadastrado
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {player.team.map((pokemon, index) => (
                    <PokemonCard key={`${pokemon.species}-${index}`} pokemon={pokemon} />
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function PokemonCard({
  pokemon,
  featured = false,
}: {
  pokemon: CobblemonPlayer['team'][number];
  featured?: boolean;
}) {
  const sprite = PokeApiService.getPixelSprite(pokemon.species, { shiny: pokemon.isShiny });

  return (
    <div
      className={`flex min-w-0 items-center gap-2 rounded-xl border p-2 ${
        featured
          ? 'border-[#facc15]/30 bg-[#14192b]'
          : 'border-white/10 bg-[#14192b]/70'
      }`}
    >
      <Image
        src={sprite}
        alt={pokemon.species}
        width={40}
        height={40}
        className="h-10 w-10 shrink-0 object-contain [image-rendering:pixelated]"
        unoptimized
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-white">
          {pokemon.nickname || pokemon.species}
        </p>
        <div className="mt-0.5 flex items-center justify-between gap-1">
          <span className="font-mono text-[11px] text-slate-400">Lv. {pokemon.level}</span>
          <div className="flex shrink-0 gap-0.5">
            {PokeApiService.getTypesForSpecies(pokemon.species).map((type) => (
              <TypeBall key={type} type={type} size="sm" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
