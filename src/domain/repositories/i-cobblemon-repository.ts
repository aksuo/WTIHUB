import { CobblemonWeek, CobblemonPlayer, CobblemonResult, PokemonTeamMember } from '../entities/cobblemon';

export interface ICobblemonRepository {
  findAllWeeks(): Promise<CobblemonWeek[]>;
  findWeekByNumber(weekNumber: number): Promise<CobblemonWeek | null>;
  getActiveWeek(): Promise<CobblemonWeek | null>;
  getPlayersByWeek(weekId: string): Promise<CobblemonPlayer[]>;
  getResultsByWeek(weekId: string): Promise<CobblemonResult[]>;
  updatePlayerTeam(playerId: string, team: PokemonTeamMember[]): Promise<void>;
  updateWeekStatus(weekId: string, status: 'active' | 'locked' | 'finished'): Promise<void>;
}
