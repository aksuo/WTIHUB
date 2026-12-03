import { CobblemonWeek, CobblemonPlayer, CobblemonResult } from '../entities/cobblemon';
import { ICobblemonRepository } from '../repositories/i-cobblemon-repository';

export interface GetCobblemonWeekOutput {
  week: CobblemonWeek;
  players: CobblemonPlayer[];
  results: CobblemonResult[];
}

export class GetCobblemonWeekUseCase {
  constructor(private readonly cobblemonRepository: ICobblemonRepository) {}

  async execute(weekNumber?: number): Promise<GetCobblemonWeekOutput | null> {
    const week = weekNumber
      ? await this.cobblemonRepository.findWeekByNumber(weekNumber)
      : await this.cobblemonRepository.getActiveWeek();

    if (!week) return null;

    const [players, results] = await Promise.all([
      this.cobblemonRepository.getPlayersByWeek(week.id),
      week.isFinished ? this.cobblemonRepository.getResultsByWeek(week.id) : Promise.resolve([])
    ]);

    return {
      week,
      players,
      results
    };
  }
}
