import { PokemonTeamMember } from '@/domain/entities/cobblemon';

const storageKey = (weekNumber: number) => `wti-cobblemon-week-${weekNumber}-team`;

function isTeamMember(value: unknown): value is PokemonTeamMember {
  if (typeof value !== 'object' || value === null) return false;
  const member = value as Record<string, unknown>;

  return (
    typeof member.species === 'string' &&
    typeof member.level === 'number' &&
    Number.isInteger(member.level) &&
    member.level >= 1 &&
    member.level <= 100 &&
    Array.isArray(member.moves) &&
    member.moves.every((move) => typeof move === 'string') &&
    (member.nickname === undefined || typeof member.nickname === 'string') &&
    (member.item === undefined || typeof member.item === 'string') &&
    (member.ability === undefined || typeof member.ability === 'string') &&
    (member.isShiny === undefined || typeof member.isShiny === 'boolean') &&
    (member.gender === undefined || ['M', 'F', 'N'].includes(String(member.gender)))
  );
}

export function readWeekTeam(weekNumber: number): PokemonTeamMember[] | null {
  if (typeof window === 'undefined') return null;

  try {
    const stored = window.localStorage.getItem(storageKey(weekNumber));
    if (stored === null) return null;

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length > 6 || !parsed.every(isTeamMember)) {
      throw new Error(`Invalid saved team for week ${weekNumber}`);
    }

    return parsed;
  } catch (error) {
    console.error('Não foi possível ler o time salvo da semana:', error);
    return null;
  }
}

export function saveWeekTeam(weekNumber: number, team: PokemonTeamMember[]): boolean {
  if (typeof window === 'undefined') return false;

  try {
    window.localStorage.setItem(storageKey(weekNumber), JSON.stringify(team));
    return true;
  } catch (error) {
    console.error('Não foi possível salvar o time desta semana:', error);
    return false;
  }
}
