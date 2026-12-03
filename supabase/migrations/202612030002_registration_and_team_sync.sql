DROP FUNCTION IF EXISTS public.start_championship(SMALLINT, SMALLINT, TEXT, UUID[], JSONB, UUID);

CREATE OR REPLACE FUNCTION public.open_championship_registration(
    p_week_number SMALLINT,
    p_season_number SMALLINT,
    p_title TEXT,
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
    loot_value JSONB;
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
    IF p_title IS NULL OR length(trim(p_title)) NOT BETWEEN 1 AND 120 THEN
        RAISE EXCEPTION 'Invalid championship title';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.championship_events
        WHERE status IN ('registration', 'bracket_live')
    ) THEN
        RAISE EXCEPTION 'Another championship is already active';
    END IF;

    SELECT level_cap, loot INTO level_cap_value, loot_value
    FROM public.cobblemon_weeks
    WHERE week_number = p_week_number AND status = 'active'
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected league is not active';
    END IF;

    INSERT INTO public.championship_events (
        season_number, week_number, title, level_cap, status, format,
        loot, starts_at, created_by
    ) VALUES (
        p_season_number, p_week_number, trim(p_title), level_cap_value, 'registration',
        'single_elimination_6v6_third_place', loot_value, NULL, p_admin_id
    )
    RETURNING id INTO event_id;

    RETURN event_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.register_championship_participant(
    p_event_id UUID,
    p_profile_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    event_status TEXT;
    participant_count INT;
BEGIN
    SELECT status INTO event_status
    FROM public.championship_events
    WHERE id = p_event_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Championship not found';
    END IF;
    IF event_status <> 'registration' THEN
        RAISE EXCEPTION 'Registration is closed';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_profile_id) THEN
        RAISE EXCEPTION 'Trainer profile not found';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.championship_participants
        WHERE event_id = p_event_id AND profile_id = p_profile_id
    ) THEN
        RETURN FALSE;
    END IF;

    SELECT COUNT(*) INTO participant_count
    FROM public.championship_participants
    WHERE event_id = p_event_id;
    IF participant_count >= 6 THEN
        RAISE EXCEPTION 'Championship registration is full';
    END IF;

    INSERT INTO public.championship_participants (event_id, profile_id)
    VALUES (p_event_id, p_profile_id);
    RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.draw_championship_bracket(
    p_event_id UUID,
    p_admin_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    participant_count INT;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE id = p_admin_id AND role = 'admin'::user_role
    ) THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;

    PERFORM 1 FROM public.championship_events
    WHERE id = p_event_id AND status = 'registration'
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Championship is not accepting registrations';
    END IF;

    SELECT COUNT(*) INTO participant_count
    FROM public.championship_participants
    WHERE event_id = p_event_id;
    IF participant_count <> 6 THEN
        RAISE EXCEPTION 'Exactly six registered trainers are required';
    END IF;

    WITH randomized AS (
        SELECT profile_id, ROW_NUMBER() OVER (ORDER BY gen_random_uuid())::SMALLINT AS seed
        FROM public.championship_participants
        WHERE event_id = p_event_id
    )
    UPDATE public.championship_participants AS participant
    SET seed = randomized.seed,
        team_snapshot = COALESCE(live.team, participant.team_snapshot)
    FROM randomized
    LEFT JOIN public.minecraft_live_teams AS live
        ON live.profile_id = randomized.profile_id
    WHERE participant.event_id = p_event_id
      AND participant.profile_id = randomized.profile_id;

    INSERT INTO public.championship_matches (
        event_id, stage, round_number, match_number,
        player_a_profile_id, player_b_profile_id
    )
    SELECT
        p_event_id, 'round_of_6', 1, pair.match_number,
        player_a.profile_id, player_b.profile_id
    FROM (VALUES (1, 3, 4), (2, 5, 6)) AS pair(match_number, seed_a, seed_b)
    JOIN public.championship_participants AS player_a
        ON player_a.event_id = p_event_id AND player_a.seed = pair.seed_a
    JOIN public.championship_participants AS player_b
        ON player_b.event_id = p_event_id AND player_b.seed = pair.seed_b;

    UPDATE public.championship_events
    SET status = 'bracket_live',
        starts_at = NOW()
    WHERE id = p_event_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_cobblemon_team(
    p_profile_id UUID,
    p_week_id UUID,
    p_team JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF p_team IS NULL OR jsonb_typeof(p_team) <> 'array' OR jsonb_array_length(p_team) > 6 THEN
        RAISE EXCEPTION 'Team must be an array containing at most six Pokemon';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = p_profile_id
    ) THEN
        RAISE EXCEPTION 'Trainer profile not found';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.cobblemon_weeks
        WHERE id = p_week_id AND status = 'active'
    ) THEN
        RAISE EXCEPTION 'Teams can only be updated for the active league';
    END IF;

    INSERT INTO public.minecraft_live_teams (profile_id, team)
    VALUES (p_profile_id, p_team)
    ON CONFLICT (profile_id) DO UPDATE SET team = EXCLUDED.team;

    INSERT INTO public.cobblemon_players (profile_id, week_id, team)
    VALUES (p_profile_id, p_week_id, p_team)
    ON CONFLICT (profile_id, week_id) DO UPDATE SET team = EXCLUDED.team;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_active_cobblemon_week(
    p_week_number SMALLINT,
    p_admin_id UUID
)
RETURNS SMALLINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    level_cap_value SMALLINT;
    active_event_week SMALLINT;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE id = p_admin_id AND role = 'admin'::user_role
    ) THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;
    IF p_week_number NOT BETWEEN 1 AND 4 THEN
        RAISE EXCEPTION 'Invalid league week';
    END IF;

    PERFORM 1
    FROM public.cobblemon_weeks
    ORDER BY week_number
    FOR UPDATE;

    SELECT level_cap INTO level_cap_value
    FROM public.cobblemon_weeks
    WHERE week_number = p_week_number;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'League week is not configured';
    END IF;

    SELECT week_number INTO active_event_week
    FROM public.championship_events
    WHERE status IN ('registration', 'bracket_live')
    LIMIT 1
    FOR UPDATE;
    IF FOUND AND active_event_week <> p_week_number THEN
        RAISE EXCEPTION 'Another league has an active championship';
    END IF;

    UPDATE public.cobblemon_weeks
    SET status = CASE
        WHEN week_number = p_week_number THEN 'active'::week_status
        WHEN week_number < p_week_number THEN 'finished'::week_status
        ELSE 'locked'::week_status
    END;

    INSERT INTO public.minecraft_server_state (id, active_week, active_level_cap)
    VALUES ('main', p_week_number, level_cap_value)
    ON CONFLICT (id) DO UPDATE SET
        active_week = EXCLUDED.active_week,
        active_level_cap = EXCLUDED.active_level_cap;

    RETURN level_cap_value;
END;
$$;

REVOKE ALL ON FUNCTION public.open_championship_registration(SMALLINT, SMALLINT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_championship_registration(SMALLINT, SMALLINT, TEXT, UUID) TO service_role;
REVOKE ALL ON FUNCTION public.register_championship_participant(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_championship_participant(UUID, UUID) TO service_role;
REVOKE ALL ON FUNCTION public.draw_championship_bracket(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.draw_championship_bracket(UUID, UUID) TO service_role;
REVOKE ALL ON FUNCTION public.save_cobblemon_team(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_cobblemon_team(UUID, UUID, JSONB) TO service_role;
REVOKE ALL ON FUNCTION public.set_active_cobblemon_week(SMALLINT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_active_cobblemon_week(SMALLINT, UUID) TO service_role;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.championship_participants;
    END IF;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END;
$$;
