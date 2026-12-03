import { PokemonTeamMember } from '../entities/cobblemon';
import { PokeApiService } from '@/infrastructure/pokemon/pokeapi-service';

export const POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'grass',
  'electric',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'steel',
  'dark',
  'fairy',
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];

// Tabela Oficial de Dano: Tipo Atacante -> { [Tipo Defensor]: multiplicador }
export const TYPE_CHART: Record<PokemonType, Partial<Record<PokemonType, number>>> = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

export interface TypeDefenseSummary {
  type: PokemonType;
  weakCount: number;      // membros que tomam 2x ou 4x
  resistCount: number;    // membros que tomam 0.5x ou 0.25x
  immuneCount: number;    // membros imunes (0x)
  isCritical: boolean;    // fraqueza compartilhada desprotegida (>= 3 fracos sem resistencias suficientes)
}

export interface TeamSynergyReport {
  score: number; // 0 - 100
  defenseSummaries: TypeDefenseSummary[];
  criticalWeaknesses: string[];
  strengths: string[];
  recommendations: string[];
}

export class TypeSynergyCalculator {
  /**
   * Calcula o dano recebido por uma combinação de até dois tipos defensivos
   */
  public static getDamageMultiplier(attackType: PokemonType, defenderTypes: string[]): number {
    let multiplier = 1;

    for (const defType of defenderTypes) {
      const cleanDef = defType.toLowerCase() as PokemonType;
      const chartEntry = TYPE_CHART[attackType];
      if (chartEntry && chartEntry[cleanDef] !== undefined) {
        multiplier *= chartEntry[cleanDef]!;
      }
    }

    return multiplier;
  }

  /**
   * Avalia a equipe inteira
   */
  public static evaluateTeam(team: PokemonTeamMember[]): TeamSynergyReport {
    if (team.length === 0) {
      return {
        score: 0,
        defenseSummaries: [],
        criticalWeaknesses: [],
        strengths: ['Equipe vazia. Adicione Pokémon para calcular a sinergia.'],
        recommendations: ['Inscreva de 4 a 6 Pokémon para análise competitiva.'],
      };
    }

    const defenseSummaries: TypeDefenseSummary[] = [];
    const criticalWeaknesses: string[] = [];
    const strengths: string[] = [];
    const recommendations: string[] = [];

    let totalPenalties = 0;
    let totalBonuses = 0;

    for (const type of POKEMON_TYPES) {
      let weak = 0;
      let resist = 0;
      let immune = 0;

      for (const member of team) {
        const types = PokeApiService.getTypesForSpecies(member.species);
        const mult = this.getDamageMultiplier(type, types);

        if (mult > 1) weak++;
        else if (mult === 0) immune++;
        else if (mult < 1) resist++;
      }

      const isCritical = weak >= 3 && resist + immune <= 1;

      if (isCritical) {
        criticalWeaknesses.push(
          `Vulnerabilidade Crítica a ${type.toUpperCase()}: ${weak} Pokémon são fracos e há pouca ou nenhuma resistência.`
        );
        totalPenalties += 18;
      } else if (weak >= 3) {
        totalPenalties += 10;
      }

      if (immune > 0) {
        totalBonuses += 5;
      }
      if (resist >= 2) {
        totalBonuses += 3;
      }

      defenseSummaries.push({
        type,
        weakCount: weak,
        resistCount: resist,
        immuneCount: immune,
        isCritical,
      });
    }

    // Calcula Score de 0 a 100
    let calculatedScore = Math.max(10, Math.min(100, 75 - totalPenalties + totalBonuses));
    if (team.length < 4) {
      calculatedScore = Math.min(calculatedScore, 60);
    }

    // Pontos fortes
    const immuneTypes = defenseSummaries.filter((d) => d.immuneCount > 0);
    if (immuneTypes.length > 0) {
      strengths.push(
        `Imunidade a ${immuneTypes.map((i) => i.type.toUpperCase()).join(', ')} protege a equipe contra jogadas previsíveis.`
      );
    }

    const wellResisted = defenseSummaries.filter((d) => d.resistCount >= 3);
    if (wellResisted.length > 0) {
      strengths.push(
        `Excelente parede defensiva contra ${wellResisted.map((w) => w.type.toUpperCase()).join(', ')}.`
      );
    }

    // Recomendações
    if (criticalWeaknesses.length > 0) {
      recommendations.push(
        'Considere adicionar um tipo complementar ou habilidade defensiva (ex: Flying/Levitate para Ground, Steel para Fairy).'
      );
    } else {
      recommendations.push(
        'Equipe defensivamente equilibrada sem buracos críticos compartilhados.'
      );
    }

    if (team.length < 6) {
      recommendations.push(`Complete os ${6 - team.length} slots restantes para fechar a equipe singles.`);
    }

    return {
      score: calculatedScore,
      defenseSummaries,
      criticalWeaknesses,
      strengths,
      recommendations,
    };
  }
}
