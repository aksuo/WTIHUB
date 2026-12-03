export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      users: Table<
        {
          id: string;
          username: string;
          display_name: string;
          password_hash: string | null;
          role: 'user' | 'admin';
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          username: string;
          display_name: string;
          password_hash?: string | null;
          role?: 'user' | 'admin';
          created_at?: string;
          updated_at?: string;
        },
        {
          username?: string;
          display_name?: string;
          password_hash?: string | null;
          role?: 'user' | 'admin';
          updated_at?: string;
        }
      >;
      user_sessions: Table<
        {
          token_hash: string;
          user_id: string;
          expires_at: string;
          created_at: string;
        },
        {
          token_hash: string;
          user_id: string;
          expires_at: string;
          created_at?: string;
        },
        {
          expires_at?: string;
        }
      >;
      profiles: Table<
        {
          id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          role: 'user' | 'admin';
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          username: string;
          display_name: string;
          avatar_url?: string | null;
          role?: 'user' | 'admin';
          created_at?: string;
          updated_at?: string;
        },
        {
          username?: string;
          display_name?: string;
          avatar_url?: string | null;
          role?: 'user' | 'admin';
          updated_at?: string;
        }
      >;
      smps: Table<
        {
          id: string;
          slug: string;
          name: string;
          description: string;
          status: 'open' | 'locked' | 'coming_soon';
          is_featured: boolean;
          cover_image: string | null;
          display_order: number;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          slug: string;
          name: string;
          description: string;
          status?: 'open' | 'locked' | 'coming_soon';
          is_featured?: boolean;
          cover_image?: string | null;
          display_order?: number;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        },
        {
          slug?: string;
          name?: string;
          description?: string;
          status?: 'open' | 'locked' | 'coming_soon';
          is_featured?: boolean;
          cover_image?: string | null;
          display_order?: number;
          metadata?: Json;
          updated_at?: string;
        }
      >;
      cobblemon_weeks: Table<
        {
          id: string;
          week_number: number;
          title: string;
          level_cap: number;
          status: 'active' | 'locked' | 'finished';
          art_url: string | null;
          rules: Json;
          allowed_things: Json;
          loot: Json;
          start_date: string | null;
          end_date: string | null;
          timer_started_at: string | null;
          timer_ends_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          week_number: number;
          title: string;
          level_cap: number;
          status?: 'active' | 'locked' | 'finished';
          art_url?: string | null;
          rules?: Json;
          allowed_things?: Json;
          loot?: Json;
          start_date?: string | null;
          end_date?: string | null;
          timer_started_at?: string | null;
          timer_ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          week_number?: number;
          title?: string;
          level_cap?: number;
          status?: 'active' | 'locked' | 'finished';
          art_url?: string | null;
          rules?: Json;
          allowed_things?: Json;
          loot?: Json;
          start_date?: string | null;
          end_date?: string | null;
          timer_started_at?: string | null;
          timer_ends_at?: string | null;
          updated_at?: string;
        }
      >;
      cobblemon_players: Table<
        {
          id: string;
          profile_id: string;
          week_id: string;
          points: number;
          badges: Json;
          team: Json;
          placement: number | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          profile_id: string;
          week_id: string;
          points?: number;
          badges?: Json;
          team?: Json;
          placement?: number | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          profile_id?: string;
          week_id?: string;
          points?: number;
          badges?: Json;
          team?: Json;
          placement?: number | null;
          updated_at?: string;
        }
      >;
      cobblemon_results: Table<
        {
          id: string;
          week_id: string;
          player_id: string;
          position: number;
          points_earned: number;
          notes: string | null;
          created_at: string;
        },
        {
          id?: string;
          week_id: string;
          player_id: string;
          position: number;
          points_earned?: number;
          notes?: string | null;
          created_at?: string;
        },
        {
          week_id?: string;
          player_id?: string;
          position?: number;
          points_earned?: number;
          notes?: string | null;
        }
      >;
      minecraft_accounts: Table<
        { minecraft_uuid: string; profile_id: string; created_at: string },
        { minecraft_uuid: string; profile_id: string; created_at?: string },
        { profile_id?: string }
      >;
      minecraft_live_teams: Table<
        { profile_id: string; team: Json; updated_at: string },
        { profile_id: string; team?: Json; updated_at?: string },
        { team?: Json; updated_at?: string }
      >;
      minecraft_server_state: Table<
        {
          id: string;
          smp_started: boolean;
          active_week: number;
          active_level_cap: number;
          enabled_generations: Json;
          updated_at: string;
        },
        {
          id?: string;
          smp_started?: boolean;
          active_week?: number;
          active_level_cap?: number;
          enabled_generations?: Json;
          updated_at?: string;
        },
        {
          smp_started?: boolean;
          active_week?: number;
          active_level_cap?: number;
          enabled_generations?: Json;
          updated_at?: string;
        }
      >;
      championship_events: Table<
        {
          id: string;
          season_number: number;
          week_number: number;
          title: string;
          level_cap: number;
          status: 'draft' | 'registration' | 'bracket_live' | 'completed' | 'cancelled';
          format: 'single_elimination_6v6_third_place';
          placement_points: Json;
          loot: Json;
          starts_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          season_number?: number;
          week_number: number;
          title: string;
          level_cap: number;
          status?: 'draft' | 'registration' | 'bracket_live' | 'completed' | 'cancelled';
          format?: 'single_elimination_6v6_third_place';
          placement_points?: Json;
          loot?: Json;
          starts_at?: string | null;
          created_by?: string | null;
        },
        {
          title?: string;
          level_cap?: number;
          status?: 'draft' | 'registration' | 'bracket_live' | 'completed' | 'cancelled';
          placement_points?: Json;
          loot?: Json;
          starts_at?: string | null;
        }
      >;
      championship_participants: Table<
        {
          event_id: string;
          profile_id: string;
          seed: number | null;
          team_snapshot: Json;
          placement: number | null;
          points: number;
          registered_at: string;
        },
        {
          event_id: string;
          profile_id: string;
          seed?: number | null;
          team_snapshot?: Json;
          placement?: number | null;
          points?: number;
          registered_at?: string;
        },
        { seed?: number | null; team_snapshot?: Json; placement?: number | null; points?: number }
      >;
      championship_matches: Table<
        {
          id: string;
          event_id: string;
          stage: 'round_of_6' | 'semifinal' | 'final' | 'third_place';
          round_number: number;
          match_number: number;
          player_a_profile_id: string;
          player_b_profile_id: string;
          status: 'scheduled' | 'awaiting_admin' | 'confirmed' | 'cancelled';
          reported_winner_profile_id: string | null;
          winner_profile_id: string | null;
          is_draw: boolean;
          confirmed_by: string | null;
          confirmed_at: string | null;
          result_method: 'battle' | 'forfeit' | 'admin_decision';
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          event_id: string;
          stage: 'round_of_6' | 'semifinal' | 'final' | 'third_place';
          round_number: number;
          match_number: number;
          player_a_profile_id: string;
          player_b_profile_id: string;
          status?: 'scheduled' | 'awaiting_admin' | 'confirmed' | 'cancelled';
          result_method?: 'battle' | 'forfeit' | 'admin_decision';
        },
        {
          status?: 'scheduled' | 'awaiting_admin' | 'confirmed' | 'cancelled';
          reported_winner_profile_id?: string | null;
          winner_profile_id?: string | null;
          is_draw?: boolean;
          confirmed_by?: string | null;
          confirmed_at?: string | null;
          result_method?: 'battle' | 'forfeit' | 'admin_decision';
        }
      >;
      championship_match_reports: Table<
        {
          id: string;
          match_id: string;
          winner_profile_id: string | null;
          is_draw: boolean;
          source: 'minecraft' | 'admin';
          source_event_id: string | null;
          details: Json;
          review_status: 'pending' | 'accepted' | 'rejected';
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_note: string | null;
          created_at: string;
        },
        {
          id?: string;
          match_id: string;
          winner_profile_id?: string | null;
          is_draw?: boolean;
          source: 'minecraft' | 'admin';
          source_event_id?: string | null;
          details?: Json;
          review_status?: 'pending' | 'accepted' | 'rejected';
        },
        {
          review_status?: 'pending' | 'accepted' | 'rejected';
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_note?: string | null;
        }
      >;
    };
    Views: {
      championship_standings: {
        Row: {
          event_id: string;
          profile_id: string;
          display_name: string;
          username: string;
          seed: number | null;
          played: number;
          wins: number;
          draws: number;
          losses: number;
          points: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      open_championship_registration: {
        Args: {
          p_week_number: number;
          p_season_number: number;
          p_title: string;
          p_admin_id: string;
        };
        Returns: string;
      };
      register_championship_participant: {
        Args: {
          p_event_id: string;
          p_profile_id: string;
        };
        Returns: boolean;
      };
      draw_championship_bracket: {
        Args: {
          p_event_id: string;
          p_admin_id: string;
        };
        Returns: undefined;
      };
      save_cobblemon_team: {
        Args: {
          p_profile_id: string;
          p_week_id: string;
          p_team: Json;
        };
        Returns: undefined;
      };
      set_active_cobblemon_week: {
        Args: {
          p_week_number: number;
          p_admin_id: string;
        };
        Returns: number;
      };
      start_active_cobblemon_week_timer: {
        Args: {
          p_admin_id: string;
        };
        Returns: Array<{
          week_number: number;
          timer_started_at: string;
          timer_ends_at: string;
          already_started: boolean;
        }>;
      };
      record_championship_result: {
        Args: {
          p_match_id: string;
          p_winner_profile_id: string;
          p_result_method: string;
          p_admin_id: string;
        };
        Returns: undefined;
      };
      submit_minecraft_match_report: {
        Args: {
          p_player_a_uuid: string;
          p_player_b_uuid: string;
          p_winner_uuid: string | null;
          p_is_draw: boolean;
          p_battle_id: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
