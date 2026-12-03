CREATE INDEX IF NOT EXISTS idx_user_sessions_expiry
    ON public.user_sessions(expires_at);

ALTER TABLE public.championship_events
    ADD COLUMN IF NOT EXISTS placement_points JSONB NOT NULL
        DEFAULT '{"1":10,"2":6,"3":4,"4":2,"5":1,"6":1}'::jsonb,
    ADD COLUMN IF NOT EXISTS loot JSONB NOT NULL
        DEFAULT '{"champion":[],"runner_up":[],"third_place":[]}'::jsonb;

ALTER TABLE public.cobblemon_weeks
    ADD COLUMN IF NOT EXISTS loot JSONB NOT NULL
        DEFAULT '{"champion":[],"runner_up":[],"third_place":[]}'::jsonb;

ALTER TABLE public.championship_participants
    ADD COLUMN IF NOT EXISTS placement SMALLINT CHECK (placement BETWEEN 1 AND 6),
    ADD COLUMN IF NOT EXISTS points SMALLINT NOT NULL DEFAULT 0 CHECK (points >= 0);

ALTER TABLE public.championship_matches
    ADD COLUMN IF NOT EXISTS result_method TEXT NOT NULL DEFAULT 'battle'
        CHECK (result_method IN ('battle', 'forfeit', 'admin_decision'));

ALTER TABLE public.championship_events
    DROP CONSTRAINT IF EXISTS championship_events_status_check,
    DROP CONSTRAINT IF EXISTS championship_events_format_check;
ALTER TABLE public.championship_events
    ADD CONSTRAINT championship_events_status_check
        CHECK (status IN ('draft', 'registration', 'bracket_live', 'completed', 'cancelled')),
    ADD CONSTRAINT championship_events_format_check
        CHECK (format = 'single_elimination_6v6_third_place');
ALTER TABLE public.championship_events
    ALTER COLUMN status SET DEFAULT 'draft',
    ALTER COLUMN format SET DEFAULT 'single_elimination_6v6_third_place';

ALTER TABLE public.championship_matches
    DROP CONSTRAINT IF EXISTS championship_matches_stage_check;
ALTER TABLE public.championship_matches
    ADD CONSTRAINT championship_matches_stage_check
        CHECK (stage IN ('round_of_6', 'semifinal', 'final', 'third_place'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_championship
    ON public.championship_events ((1))
    WHERE status IN ('registration', 'bracket_live');

DROP FUNCTION IF EXISTS public.generate_round_robin_matches(UUID);
DROP FUNCTION IF EXISTS public.generate_playoff_semifinals(UUID);
DROP FUNCTION IF EXISTS public.generate_championship_final(UUID);
DROP FUNCTION IF EXISTS public.review_championship_match_report(UUID, BOOLEAN, TEXT);

CREATE OR REPLACE VIEW public.championship_standings
WITH (security_invoker = true) AS
SELECT
    p.event_id,
    p.profile_id,
    profiles.display_name,
    profiles.username,
    p.seed,
    COUNT(m.id) FILTER (WHERE m.status = 'confirmed')::INT AS played,
    COUNT(m.id) FILTER (
        WHERE m.status = 'confirmed'
          AND NOT m.is_draw
          AND m.winner_profile_id = p.profile_id
    )::INT AS wins,
    0::INT AS draws,
    COUNT(m.id) FILTER (
        WHERE m.status = 'confirmed'
          AND NOT m.is_draw
          AND m.winner_profile_id <> p.profile_id
    )::INT AS losses,
    p.points::INT AS points
FROM public.championship_participants p
JOIN public.profiles ON profiles.id = p.profile_id
LEFT JOIN public.championship_matches m
    ON m.event_id = p.event_id
   AND p.profile_id IN (m.player_a_profile_id, m.player_b_profile_id)
GROUP BY p.event_id, p.profile_id, profiles.display_name, profiles.username, p.seed, p.points;

CREATE OR REPLACE FUNCTION public.start_championship(
    p_week_number SMALLINT,
    p_season_number SMALLINT,
    p_title TEXT,
    p_participant_ids UUID[],
    p_loot JSONB,
    p_admin_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    event_id UUID;
    level_cap_value SMALLINT;
    valid_participants INT;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE id = p_admin_id AND role = 'admin'::user_role
    ) THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;
    IF p_week_number NOT BETWEEN 1 AND 4 OR p_season_number < 1 THEN
        RAISE EXCEPTION 'Invalid league or season';
    END IF;
    IF COALESCE(array_length(p_participant_ids, 1), 0) <> 6
       OR (SELECT COUNT(DISTINCT id) FROM unnest(p_participant_ids) AS ids(id)) <> 6 THEN
        RAISE EXCEPTION 'Exactly six unique participants are required';
    END IF;
    SELECT COUNT(*) INTO valid_participants
    FROM public.profiles
    WHERE id = ANY(p_participant_ids);
    IF valid_participants <> 6 THEN
        RAISE EXCEPTION 'A participant profile does not exist';
    END IF;
    IF p_loot IS NULL OR jsonb_typeof(p_loot) <> 'object' THEN
        RAISE EXCEPTION 'Invalid loot configuration';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.championship_events
        WHERE status IN ('registration', 'bracket_live')
    ) THEN
        RAISE EXCEPTION 'Another championship is already active';
    END IF;

    SELECT level_cap INTO level_cap_value
    FROM public.cobblemon_weeks
    WHERE week_number = p_week_number;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'League week is not configured';
    END IF;

    INSERT INTO public.championship_events (
        season_number, week_number, title, level_cap, status, format,
        loot, starts_at, created_by
    ) VALUES (
        p_season_number, p_week_number, p_title, level_cap_value, 'bracket_live',
        'single_elimination_6v6_third_place', p_loot, NOW(), p_admin_id
    )
    RETURNING id INTO event_id;

    INSERT INTO public.championship_participants (event_id, profile_id, seed, team_snapshot)
    SELECT
        event_id,
        selected.profile_id,
        ROW_NUMBER() OVER (ORDER BY gen_random_uuid())::SMALLINT,
        COALESCE(live.team, '[]'::jsonb)
    FROM unnest(p_participant_ids) AS selected(profile_id)
    LEFT JOIN public.minecraft_live_teams live ON live.profile_id = selected.profile_id;

    INSERT INTO public.championship_matches (
        event_id, stage, round_number, match_number,
        player_a_profile_id, player_b_profile_id
    ) VALUES
        (
            event_id, 'round_of_6', 1, 1,
            (SELECT profile_id FROM public.championship_participants WHERE championship_participants.event_id = start_championship.event_id AND seed = 3),
            (SELECT profile_id FROM public.championship_participants WHERE championship_participants.event_id = start_championship.event_id AND seed = 4)
        ),
        (
            event_id, 'round_of_6', 1, 2,
            (SELECT profile_id FROM public.championship_participants WHERE championship_participants.event_id = start_championship.event_id AND seed = 5),
            (SELECT profile_id FROM public.championship_participants WHERE championship_participants.event_id = start_championship.event_id AND seed = 6)
        );

    UPDATE public.cobblemon_weeks
    SET status = CASE
        WHEN week_number = p_week_number THEN 'active'::week_status
        WHEN week_number < p_week_number THEN 'finished'::week_status
        ELSE 'locked'::week_status
    END;
    UPDATE public.minecraft_server_state
    SET smp_started = true,
        active_week = p_week_number,
        active_level_cap = level_cap_value
    WHERE id = 'main';

    RETURN event_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_championship_result(
    p_match_id UUID,
    p_winner_profile_id UUID,
    p_result_method TEXT,
    p_admin_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    event_id UUID;
    target_match public.championship_matches%ROWTYPE;
    round_match_count INT;
    semifinal_match_count INT;
    final_match_count INT;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE id = p_admin_id AND role = 'admin'::user_role
    ) THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;
    IF p_result_method NOT IN ('battle', 'forfeit', 'admin_decision') THEN
        RAISE EXCEPTION 'Invalid result method';
    END IF;

    SELECT m.event_id INTO event_id
    FROM public.championship_matches m
    WHERE m.id = p_match_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Match not found';
    END IF;
    PERFORM 1 FROM public.championship_events WHERE id = event_id FOR UPDATE;
    SELECT * INTO target_match
    FROM public.championship_matches
    WHERE id = p_match_id
    FOR UPDATE;
    IF target_match.status NOT IN ('scheduled', 'awaiting_admin') THEN
        RAISE EXCEPTION 'Match is already decided';
    END IF;
    IF p_winner_profile_id NOT IN (target_match.player_a_profile_id, target_match.player_b_profile_id) THEN
        RAISE EXCEPTION 'Winner must be one of the match participants';
    END IF;

    UPDATE public.championship_matches
    SET status = 'confirmed',
        winner_profile_id = p_winner_profile_id,
        reported_winner_profile_id = NULL,
        is_draw = false,
        result_method = p_result_method,
        confirmed_by = p_admin_id,
        confirmed_at = NOW()
    WHERE id = p_match_id;

    IF target_match.stage = 'round_of_6' THEN
        SELECT COUNT(*) INTO round_match_count
        FROM public.championship_matches
        WHERE event_id = target_match.event_id
          AND stage = 'round_of_6'
          AND status = 'confirmed';
        IF round_match_count = 2 AND NOT EXISTS (
            SELECT 1 FROM public.championship_matches
            WHERE event_id = target_match.event_id AND stage = 'semifinal'
        ) THEN
            INSERT INTO public.championship_matches (
                event_id, stage, round_number, match_number,
                player_a_profile_id, player_b_profile_id
            ) VALUES
                (
                    target_match.event_id, 'semifinal', 1, 1,
                    (SELECT profile_id FROM public.championship_participants WHERE event_id = target_match.event_id AND seed = 1),
                    (SELECT winner_profile_id FROM public.championship_matches WHERE event_id = target_match.event_id AND stage = 'round_of_6' AND match_number = 2)
                ),
                (
                    target_match.event_id, 'semifinal', 1, 2,
                    (SELECT profile_id FROM public.championship_participants WHERE event_id = target_match.event_id AND seed = 2),
                    (SELECT winner_profile_id FROM public.championship_matches WHERE event_id = target_match.event_id AND stage = 'round_of_6' AND match_number = 1)
                );
        END IF;
    ELSIF target_match.stage = 'semifinal' THEN
        SELECT COUNT(*) INTO semifinal_match_count
        FROM public.championship_matches
        WHERE event_id = target_match.event_id
          AND stage = 'semifinal'
          AND status = 'confirmed';
        IF semifinal_match_count = 2 AND NOT EXISTS (
            SELECT 1 FROM public.championship_matches
            WHERE event_id = target_match.event_id AND stage = 'final'
        ) THEN
            INSERT INTO public.championship_matches (
                event_id, stage, round_number, match_number,
                player_a_profile_id, player_b_profile_id
            )
            SELECT target_match.event_id, next_stage.stage, 1, 1,
                   next_stage.player_a, next_stage.player_b
            FROM (
                SELECT 'final'::TEXT AS stage,
                       (ARRAY_AGG(winner_profile_id ORDER BY match_number))[1] AS player_a,
                       (ARRAY_AGG(winner_profile_id ORDER BY match_number))[2] AS player_b
                FROM public.championship_matches
                WHERE event_id = target_match.event_id AND stage = 'semifinal'
                UNION ALL
                SELECT 'third_place'::TEXT,
                       (ARRAY_AGG(
                           CASE WHEN winner_profile_id = player_a_profile_id THEN player_b_profile_id ELSE player_a_profile_id END
                           ORDER BY match_number
                       ))[1],
                       (ARRAY_AGG(
                           CASE WHEN winner_profile_id = player_a_profile_id THEN player_b_profile_id ELSE player_a_profile_id END
                           ORDER BY match_number
                       ))[2]
                FROM public.championship_matches
                WHERE event_id = target_match.event_id AND stage = 'semifinal'
            ) AS next_stage;
        END IF;
    ELSIF target_match.stage IN ('final', 'third_place') THEN
        SELECT COUNT(*) INTO final_match_count
        FROM public.championship_matches
        WHERE event_id = target_match.event_id
          AND stage IN ('final', 'third_place')
          AND status = 'confirmed';
        IF final_match_count = 2 THEN
            WITH final_result AS (
                SELECT winner_profile_id,
                       CASE WHEN winner_profile_id = player_a_profile_id THEN player_b_profile_id ELSE player_a_profile_id END AS runner_up
                FROM public.championship_matches
                WHERE event_id = target_match.event_id AND stage = 'final'
            ),
            bronze_result AS (
                SELECT winner_profile_id,
                       CASE WHEN winner_profile_id = player_a_profile_id THEN player_b_profile_id ELSE player_a_profile_id END AS fourth_place
                FROM public.championship_matches
                WHERE event_id = target_match.event_id AND stage = 'third_place'
            ),
            opening_losers AS (
                SELECT CASE WHEN m.winner_profile_id = m.player_a_profile_id THEN m.player_b_profile_id ELSE m.player_a_profile_id END AS profile_id,
                       ROW_NUMBER() OVER (ORDER BY p.seed) + 4 AS placement
                FROM public.championship_matches m
                JOIN public.championship_participants p
                  ON p.event_id = m.event_id
                 AND p.profile_id = CASE WHEN m.winner_profile_id = m.player_a_profile_id THEN m.player_b_profile_id ELSE m.player_a_profile_id END
                WHERE m.event_id = target_match.event_id AND m.stage = 'round_of_6'
            ),
            placements AS (
                SELECT winner_profile_id AS profile_id, 1::SMALLINT AS placement FROM final_result
                UNION ALL SELECT runner_up, 2::SMALLINT FROM final_result
                UNION ALL SELECT winner_profile_id, 3::SMALLINT FROM bronze_result
                UNION ALL SELECT fourth_place, 4::SMALLINT FROM bronze_result
                UNION ALL SELECT profile_id, placement::SMALLINT FROM opening_losers
            )
            UPDATE public.championship_participants participant
            SET placement = placements.placement,
                points = COALESCE((event.placement_points ->> placements.placement::TEXT)::SMALLINT, 0)
            FROM placements
            JOIN public.championship_events event ON event.id = target_match.event_id
            WHERE participant.event_id = target_match.event_id
              AND participant.profile_id = placements.profile_id;

            UPDATE public.championship_events
            SET status = 'completed'
            WHERE id = target_match.event_id;
        END IF;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.start_championship(SMALLINT, SMALLINT, TEXT, UUID[], JSONB, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_championship(SMALLINT, SMALLINT, TEXT, UUID[], JSONB, UUID) TO service_role;
REVOKE ALL ON FUNCTION public.record_championship_result(UUID, UUID, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_championship_result(UUID, UUID, TEXT, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.submit_minecraft_match_report(UUID, UUID, UUID, BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_minecraft_match_report(UUID, UUID, UUID, BOOLEAN, TEXT) TO service_role;
