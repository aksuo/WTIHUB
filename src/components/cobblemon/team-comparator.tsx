'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Swords, ShieldAlert, Check, AlertTriangle, ArrowRight, Trophy } from 'lucide-react';
import { CobblemonPlayer, PokemonTeamMember } from '@/domain/entities/cobblemon';
import { PokeApiService } from '@/infrastructure/pokemon/pokeapi-service';
import { TypeSynergyCalculator, PokemonType } from '@/domain/services/type-synergy-calculator';
import { cn } from '@/lib/utils';

interface TeamComparatorProps {
  userTeam: PokemonTeamMember[];
  opponents: CobblemonPlayer[];
  weekNumber: number;
}

export function TeamComparator({ userTeam, opponents, weekNumber }: TeamComparatorProps) {
  // Apenas semanas 3 e 4 têm o comparador de matchups avançados
  const isAvailable = weekNumber >= 3;
  const [selectedOpponentId, setSelectedOpponentId] = useState<string>(opponents[0]?.id || '');

  if (!isAvailable) {
    return (
      <div className="p-5 border border-neutral-900 bg-[#060606] text-xs font-mono text-neutral-500 flex items-center justify-between">
        <span>// COMPARADOR DE TIMES & HEAD-TO-HEAD</span>
        <span className="text-neutral-600">Disponível a partir da Semana 03 (Fase dos Playoffs)</span>
      </div>
    );
  }

  const currentOpponent = opponents.find((o) => o.id === selectedOpponentId) || opponents[0];
  const opponentTeam = currentOpponent?.team || [];

  // Analisa confronto: quais membros do user batem super efetivo nos membros do rival
  const matchAdvantages = userTeam.map((myMember) => {
    const myTypes = PokeApiService.getTypesForSpecies(myMember.species);
    const superEffectiveAgainst = opponentTeam.filter((oppMember) => {
      const oppTypes = PokeApiService.getTypesForSpecies(oppMember.species);
      return myTypes.some((atkType) => {
        return TypeSynergyCalculator.getDamageMultiplier(atkType as PokemonType, oppTypes) > 1;
      });
    });

    return {
      member: myMember,
      threatCount: superEffectiveAgainst.length,
      threatTargets: superEffectiveAgainst.map((t) => t.species),
    };
  });

  // Analisa ameacas do rival contra o user
  const opponentThreats = opponentTeam.map((oppMember) => {
    const oppTypes = PokeApiService.getTypesForSpecies(oppMember.species);
    const targets = userTeam.filter((myMember) => {
      const myTypes = PokeApiService.getTypesForSpecies(myMember.species);
      return oppTypes.some((atkType) => {
        return TypeSynergyCalculator.getDamageMultiplier(atkType as PokemonType, myTypes) > 1;
      });
    });

    return {
      member: oppMember,
      dangerCount: targets.length,
      dangerTargets: targets.map((t) => t.species),
    };
  });

  return (
    <div className="p-6 border border-neutral-800 bg-[#080808] space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-900">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Swords className="w-4 h-4 text-[#E60012]" />
            <span className="text-[10px] font-mono uppercase text-[#E60012] font-bold">
              FASE {weekNumber.toString().padStart(2, '0')} // CONFRONTO DIRETO
            </span>
          </div>
          <h3 className="text-xl font-black uppercase italic tracking-tight text-white">
            COMPARADOR DE TIMES // MATCHUP SCOUT
          </h3>
        </div>

        {/* Seletor de Adversário */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-neutral-500">Adversário:</span>
          <select
            value={selectedOpponentId}
            onChange={(e) => setSelectedOpponentId(e.target.value)}
            className="bg-black border border-neutral-700 text-white px-3 py-1.5 focus:outline-none focus:border-white font-bold"
          >
            {opponents.map((opp) => (
              <option key={opp.id} value={opp.id}>
                {opp.profile?.displayName} (@{opp.profile?.username})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid de Comparação Lado a Lado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Lado Esquerdo: Seu Time */}
        <div className="p-4 border border-neutral-800 bg-black space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-900">
            <span className="font-bold text-sm uppercase text-white flex items-center gap-2">
              <span className="w-2 h-2 bg-[#00FF66]" /> Seu Time
            </span>
            <span className="text-[10px] font-mono text-neutral-500">{userTeam.length} Pokémon</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {userTeam.map((pkmn, idx) => {
              const types = PokeApiService.getTypesForSpecies(pkmn.species);
              const adv = matchAdvantages[idx];

              return (
                <div key={idx} className="bg-[#0c0c0c] border border-neutral-900 p-2 flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <div className="relative w-9 h-9">
                      <Image
                        src={PokeApiService.getPixelSprite(pkmn.species, { shiny: pkmn.isShiny })}
                        alt={pkmn.species}
                        fill
                        className="object-contain"
                        style={{ imageRendering: 'pixelated' }}
                        unoptimized
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block truncate">{pkmn.species}</span>
                      <span className="text-[9px] font-mono text-neutral-500">L{pkmn.level}</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-1 border-t border-neutral-900 text-[9px] font-mono">
                    {adv && adv.threatCount > 0 ? (
                      <span className="text-[#00FF66] font-bold block">
                        Vence {adv.threatCount} do rival
                      </span>
                    ) : (
                      <span className="text-neutral-600 block">Sem vantagem</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lado Direito: Time do Adversário */}
        <div className="p-4 border border-neutral-800 bg-black space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-900">
            <span className="font-bold text-sm uppercase text-white flex items-center gap-2">
              <span className="w-2 h-2 bg-[#E60012]" /> {currentOpponent?.profile?.displayName}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">{opponentTeam.length} Pokémon</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {opponentTeam.map((pkmn, idx) => {
              const threat = opponentThreats[idx];

              return (
                <div key={idx} className="bg-[#0c0c0c] border border-neutral-900 p-2 flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <div className="relative w-9 h-9">
                      <Image
                        src={PokeApiService.getPixelSprite(pkmn.species, { shiny: pkmn.isShiny })}
                        alt={pkmn.species}
                        fill
                        className="object-contain"
                        style={{ imageRendering: 'pixelated' }}
                        unoptimized
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block truncate">{pkmn.species}</span>
                      <span className="text-[9px] font-mono text-neutral-500">L{pkmn.level}</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-1 border-t border-neutral-900 text-[9px] font-mono">
                    {threat && threat.dangerCount > 0 ? (
                      <span className="text-[#FF4D4D] font-bold block">
                        Ameaça {threat.dangerCount} seus
                      </span>
                    ) : (
                      <span className="text-neutral-600 block">Neutro</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Relatório Tático do Confronto */}
      <div className="p-4 border border-neutral-900 bg-[#060606] text-xs font-mono space-y-2">
        <span className="text-neutral-400 font-bold uppercase block">// ANÁLISE DO SCOUT:</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-neutral-300">
          <div>
            <span className="text-[#00FF66] font-bold block mb-1">► Suas Principais Armas:</span>
            <ul className="space-y-1 text-neutral-400">
              {matchAdvantages
                .filter((a) => a.threatCount > 0)
                .slice(0, 3)
                .map((a, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#00FF66]" />
                    <span><strong>{a.member.species}</strong> bate com vantagem em {a.threatTargets.join(', ')}.</span>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <span className="text-[#FF4D4D] font-bold block mb-1">► Maiores Ameaças do Rival:</span>
            <ul className="space-y-1 text-neutral-400">
              {opponentThreats
                .filter((t) => t.dangerCount > 0)
                .slice(0, 3)
                .map((t, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FF4D4D]" />
                    <span><strong>{t.member.species}</strong> dele causa dano super efetivo em {t.dangerTargets.join(', ')}.</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
