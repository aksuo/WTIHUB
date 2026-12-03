import { ICobblemonRepository } from '@/domain/repositories/i-cobblemon-repository';
import {
  CobblemonWeek,
  CobblemonPlayer,
  CobblemonResult,
  PokemonTeamMember,
  WeekRule,
  AllowedCategory
} from '@/domain/entities/cobblemon';
import { Profile } from '@/domain/entities/profile';
import { supabaseClient } from '../client';
import { Json } from '@/types/database.types';

export class SupabaseCobblemonRepository implements ICobblemonRepository {
  async findAllWeeks(): Promise<CobblemonWeek[]> {
    const { data, error } = await supabaseClient
      .from('cobblemon_weeks')
      .select('*')
      .order('week_number', { ascending: true });

    if (error) {
      console.error('Erro ao buscar semanas do Cobblemon:', error);
      return [];
    }

    return (data || []).map(this.mapWeekToEntity);
  }

  async findWeekByNumber(weekNumber: number): Promise<CobblemonWeek | null> {
    const { data, error } = await supabaseClient
      .from('cobblemon_weeks')
      .select('*')
      .eq('week_number', weekNumber)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapWeekToEntity(data);
  }

  async getActiveWeek(): Promise<CobblemonWeek | null> {
    const { data, error } = await supabaseClient
      .from('cobblemon_weeks')
      .select('*')
      .eq('status', 'active')
      .order('week_number', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapWeekToEntity(data);
  }

  async getPlayersByWeek(weekId: string): Promise<CobblemonPlayer[]> {
    const { data, error } = await supabaseClient
      .from('cobblemon_players')
      .select('*, profile:profiles(*)')
      .eq('week_id', weekId)
      .order('points', { ascending: false });

    if (error) {
      console.error('Erro ao buscar jogadores da semana:', error);
      return [];
    }

    return (data || []).map((row: any) => {
      const profile = row.profile
        ? new Profile({
            id: row.profile.id,
            username: row.profile.username,
            displayName: row.profile.display_name,
            avatarUrl: row.profile.avatar_url,
            role: row.profile.role,
            createdAt: new Date(row.profile.created_at),
            updatedAt: new Date(row.profile.updated_at),
          })
        : undefined;

      return new CobblemonPlayer({
        id: row.id,
        profileId: row.profile_id,
        weekId: row.week_id,
        points: row.points,
        badges: (row.badges as string[]) || [],
        team: (row.team as PokemonTeamMember[]) || [],
        placement: row.placement,
        profile,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
      });
    });
  }

  async getResultsByWeek(weekId: string): Promise<CobblemonResult[]> {
    const { data, error } = await supabaseClient
      .from('cobblemon_results')
      .select('*, player:cobblemon_players(*, profile:profiles(*))')
      .eq('week_id', weekId)
      .order('position', { ascending: true });

    if (error) {
      console.error('Erro ao buscar resultados da semana:', error);
      return [];
    }

    return (data || []).map((row: any) => {
      let player: CobblemonPlayer | undefined = undefined;
      if (row.player) {
        const pProfile = row.player.profile
          ? new Profile({
              id: row.player.profile.id,
              username: row.player.profile.username,
              displayName: row.player.profile.display_name,
              avatarUrl: row.player.profile.avatar_url,
              role: row.player.profile.role,
              createdAt: new Date(row.player.profile.created_at),
              updatedAt: new Date(row.player.profile.updated_at),
            })
          : undefined;

        player = new CobblemonPlayer({
          id: row.player.id,
          profileId: row.player.profile_id,
          weekId: row.player.week_id,
          points: row.player.points,
          badges: (row.player.badges as string[]) || [],
          team: (row.player.team as PokemonTeamMember[]) || [],
          placement: row.player.placement,
          profile: pProfile,
          createdAt: new Date(row.player.created_at),
          updatedAt: new Date(row.player.updated_at),
        });
      }

      return new CobblemonResult({
        id: row.id,
        weekId: row.week_id,
        playerId: row.player_id,
        position: row.position,
        pointsEarned: row.points_earned,
        notes: row.notes,
        player,
        createdAt: new Date(row.created_at),
      });
    });
  }

  async updatePlayerTeam(playerId: string, team: PokemonTeamMember[]): Promise<void> {
    const teamJson: Json = team.map((member) => ({
      species: member.species,
      nickname: member.nickname,
      level: member.level,
      item: member.item,
      ability: member.ability,
      gender: member.gender,
      isShiny: member.isShiny,
      moves: member.moves,
      spriteUrl: member.spriteUrl,
    }));
    const { error } = await supabaseClient
      .from('cobblemon_players')
      .update({ team: teamJson })
      .eq('id', playerId);

    if (error) throw new Error(`Falha ao atualizar time: ${error.message}`);
  }

  async updateWeekStatus(weekId: string, status: 'active' | 'locked' | 'finished'): Promise<void> {
    const { error } = await supabaseClient
      .from('cobblemon_weeks')
      .update({ status })
      .eq('id', weekId);

    if (error) throw new Error(`Falha ao atualizar status da semana: ${error.message}`);
  }

  private mapWeekToEntity(row: any): CobblemonWeek {
    return new CobblemonWeek({
      id: row.id,
      weekNumber: row.week_number,
      title: row.title,
      levelCap: row.level_cap,
      status: row.status,
      artUrl: row.art_url,
      rules: (row.rules as WeekRule[]) || [],
      allowedThings: (row.allowed_things as AllowedCategory[]) || [],
      startDate: row.start_date ? new Date(row.start_date) : null,
      endDate: row.end_date ? new Date(row.end_date) : null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
