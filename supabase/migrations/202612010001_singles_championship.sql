CREATE TABLE IF NOT EXISTS public.minecraft_accounts (
    minecraft_uuid UUID PRIMARY KEY,
    profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.minecraft_live_teams (
    profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    team JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(team) = 'array' AND jsonb_array_length(team) <= 6),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.championship_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    season_number SMALLINT NOT NULL DEFAULT 1 CHECK (season_number > 0),
    week_number SMALLINT NOT NULL CHECK (week_number BETWEEN 1 AND 4),
    title TEXT NOT NULL,
    level_cap SMALLINT NOT NULL CHECK (level_cap IN (20, 35, 50, 70)),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'registration', 'bracket_live', 'completed', 'cancelled')),
    format TEXT NOT NULL DEFAULT 'single_elimination_6v6_third_place'
        CHECK (format = 'single_elimination_6v6_third_place'),
    placement_points JSONB NOT NULL DEFAULT '{"1":10,"2":6,"3":4,"4":2,"5":1,"6":1}'::jsonb,
    loot JSONB NOT NULL DEFAULT '{"champion":[],"runner_up":[],"third_place":[]}'::jsonb
        CHECK (jsonb_typeof(loot) = 'object'),
    starts_at TIMESTAMPTZ,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (season_number, week_number)
);

CREATE TABLE IF NOT EXISTS public.championship_participants (
    event_id UUID NOT NULL REFERENCES public.championship_events(id) ON DELETE CASCADE,
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    seed SMALLINT CHECK (seed BETWEEN 1 AND 6),
    team_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(team_snapshot) = 'array' AND jsonb_array_length(team_snapshot) <= 6),
    placement SMALLINT CHECK (placement BETWEEN 1 AND 6),
    points SMALLINT NOT NULL DEFAULT 0 CHECK (points >= 0),
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (event_id, profile_id),
    UNIQUE (event_id, seed)
);

CREATE TABLE IF NOT EXISTS public.championship_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.championship_events(id) ON DELETE CASCADE,
    stage TEXT NOT NULL CHECK (stage IN ('round_of_6', 'semifinal', 'final', 'third_place')),
    round_number SMALLINT NOT NULL CHECK (round_number > 0),
    match_number SMALLINT NOT NULL CHECK (match_number > 0),
    player_a_profile_id UUID NOT NULL,
    player_b_profile_id UUID NOT NULL,
    status TEXT NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'awaiting_admin', 'confirmed', 'cancelled')),
    reported_winner_profile_id UUID,
    winner_profile_id UUID,
    is_draw BOOLEAN NOT NULL DEFAULT FALSE,
    confirmed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    confirmed_at TIMESTAMPTZ,
    result_method TEXT NOT NULL DEFAULT 'battle'
        CHECK (result_method IN ('battle', 'forfeit', 'admin_decision')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    FOREIGN KEY (event_id, player_a_profile_id)
        REFERENCES public.championship_participants(event_id, profile_id) ON DELETE CASCADE,
    FOREIGN KEY (event_id, player_b_profile_id)
        REFERENCES public.championship_participants(event_id, profile_id) ON DELETE CASCADE,
    CHECK (player_a_profile_id <> player_b_profile_id),
    CHECK (winner_profile_id IS NULL OR winner_profile_id IN (player_a_profile_id, player_b_profile_id)),
    CHECK (reported_winner_profile_id IS NULL OR reported_winner_profile_id IN (player_a_profile_id, player_b_profile_id)),
    CHECK (NOT is_draw OR winner_profile_id IS NULL),
    UNIQUE (event_id, stage, round_number, match_number)
);

CREATE TABLE IF NOT EXISTS public.championship_match_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES public.championship_matches(id) ON DELETE CASCADE,
    winner_profile_id UUID,
    is_draw BOOLEAN NOT NULL DEFAULT FALSE,
    source TEXT NOT NULL CHECK (source IN ('minecraft', 'admin')),
    source_event_id TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    review_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (review_status IN ('pending', 'accepted', 'rejected')),
    reviewed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    review_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (match_id, source, source_event_id),
    CHECK (NOT is_draw OR winner_profile_id IS NULL)
);

CREATE INDEX IF NOT EXISTS idx_championship_events_status
    ON public.championship_events(status, starts_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_championship
    ON public.championship_events ((1))
    WHERE status IN ('registration', 'bracket_live');
CREATE INDEX IF NOT EXISTS idx_championship_matches_event_stage
    ON public.championship_matches(event_id, stage, round_number, status);
CREATE INDEX IF NOT EXISTS idx_championship_reports_pending
    ON public.championship_match_reports(review_status, created_at);

ALTER TABLE public.minecraft_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.minecraft_live_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.championship_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.championship_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.championship_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.championship_match_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage Minecraft account links" ON public.minecraft_accounts;
CREATE POLICY "Admins manage Minecraft account links"
    ON public.minecraft_accounts FOR ALL
    USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Current Minecraft teams are public" ON public.minecraft_live_teams;
CREATE POLICY "Current Minecraft teams are public"
    ON public.minecraft_live_teams FOR SELECT USING (true);

DROP POLICY IF EXISTS "Championship events are public" ON public.championship_events;
CREATE POLICY "Championship events are public"
    ON public.championship_events FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage championship events" ON public.championship_events;
CREATE POLICY "Admins manage championship events"
    ON public.championship_events FOR ALL
    USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Championship participants are public" ON public.championship_participants;
CREATE POLICY "Championship participants are public"
    ON public.championship_participants FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage championship participants" ON public.championship_participants;
CREATE POLICY "Admins manage championship participants"
    ON public.championship_participants FOR ALL
    USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Championship matches are public" ON public.championship_matches;
CREATE POLICY "Championship matches are public"
    ON public.championship_matches FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage championship matches" ON public.championship_matches;
CREATE POLICY "Admins manage championship matches"
    ON public.championship_matches FOR ALL
    USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins review championship reports" ON public.championship_match_reports;
CREATE POLICY "Admins review championship reports"
    ON public.championship_match_reports FOR ALL
    USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS trg_minecraft_live_teams_updated_at ON public.minecraft_live_teams;
CREATE TRIGGER trg_minecraft_live_teams_updated_at
    BEFORE UPDATE ON public.minecraft_live_teams
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_championship_events_updated_at ON public.championship_events;
CREATE TRIGGER trg_championship_events_updated_at
    BEFORE UPDATE ON public.championship_events
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_championship_matches_updated_at ON public.championship_matches;
CREATE TRIGGER trg_championship_matches_updated_at
    BEFORE UPDATE ON public.championship_matches
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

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
        WHERE m.status = 'confirmed' AND NOT m.is_draw
          AND m.winner_profile_id = p.profile_id
    )::INT AS wins,
    0::INT AS draws,
    COUNT(m.id) FILTER (
        WHERE m.status = 'confirmed' AND NOT m.is_draw
          AND m.winner_profile_id <> p.profile_id
    )::INT AS losses,
    p.points::INT AS points
FROM public.championship_participants p
JOIN public.profiles ON profiles.id = p.profile_id
LEFT JOIN public.championship_matches m
    ON m.event_id = p.event_id
   AND p.profile_id IN (m.player_a_profile_id, m.player_b_profile_id)
GROUP BY p.event_id, p.profile_id, profiles.display_name, profiles.username, p.seed, p.points;

CREATE OR REPLACE FUNCTION public.generate_round_robin_matches(p_event_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    participant_ids UUID[];
    round_index INT;
    match_index INT;
    last_id UUID;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.championship_events
        WHERE id = p_event_id AND status = 'registration'
          AND format = 'singles_6v6_round_robin_top4'
    ) THEN
        RAISE EXCEPTION 'Event must be open for registration';
    END IF;

    SELECT array_agg(profile_id ORDER BY seed NULLS LAST, registered_at, profile_id)
    INTO participant_ids
    FROM public.championship_participants
    WHERE event_id = p_event_id;

    IF COALESCE(array_length(participant_ids, 1), 0) <> 6 THEN
        RAISE EXCEPTION 'Exactly six participants are required';
    END IF;
    IF EXISTS (SELECT 1 FROM public.championship_matches WHERE event_id = p_event_id) THEN
        RAISE EXCEPTION 'Matches already exist for this event';
    END IF;

    FOR round_index IN 1..5 LOOP
        FOR match_index IN 1..3 LOOP
            INSERT INTO public.championship_matches (
                event_id, stage, round_number, match_number,
                player_a_profile_id, player_b_profile_id
            ) VALUES (
                p_event_id, 'round_robin', round_index, match_index,
                participant_ids[match_index], participant_ids[7 - match_index]
            );
        END LOOP;

        last_id := participant_ids[6];
        FOR match_index IN REVERSE 6..3 LOOP
            participant_ids[match_index] := participant_ids[match_index - 1];
        END LOOP;
        participant_ids[2] := last_id;
    END LOOP;

    UPDATE public.championship_events SET status = 'group_stage' WHERE id = p_event_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_playoff_semifinals(p_event_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    ranked_profiles UUID[];
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.championship_events
        WHERE id = p_event_id AND status = 'group_stage'
    ) THEN
        RAISE EXCEPTION 'Event is not in the group stage';
    END IF;
    IF (
        SELECT COUNT(*) FROM public.championship_matches
        WHERE event_id = p_event_id AND stage = 'round_robin' AND status = 'confirmed'
    ) <> 15 THEN
        RAISE EXCEPTION 'All 15 league matches must be confirmed first';
    END IF;

    SELECT array_agg(profile_id ORDER BY points DESC, wins DESC, seed NULLS LAST, username)
    INTO ranked_profiles
    FROM public.championship_standings
    WHERE event_id = p_event_id;
    IF COALESCE(array_length(ranked_profiles, 1), 0) <> 6 THEN
        RAISE EXCEPTION 'Exactly six standings are required';
    END IF;

    INSERT INTO public.championship_matches (
        event_id, stage, round_number, match_number, player_a_profile_id, player_b_profile_id
    ) VALUES
        (p_event_id, 'semifinal', 1, 1, ranked_profiles[1], ranked_profiles[4]),
        (p_event_id, 'semifinal', 1, 2, ranked_profiles[2], ranked_profiles[3]);

    UPDATE public.championship_events SET status = 'playoffs' WHERE id = p_event_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_championship_final(p_event_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    semifinal_winners UUID[];
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.championship_events
        WHERE id = p_event_id AND status = 'playoffs'
    ) THEN
        RAISE EXCEPTION 'Event is not in the playoff stage';
    END IF;
    IF (
        SELECT COUNT(*) FROM public.championship_matches
        WHERE event_id = p_event_id AND stage = 'semifinal' AND status = 'confirmed'
    ) <> 2 THEN
        RAISE EXCEPTION 'Both semifinal results must be confirmed first';
    END IF;

    SELECT array_agg(winner_profile_id ORDER BY match_number)
    INTO semifinal_winners
    FROM public.championship_matches
    WHERE event_id = p_event_id AND stage = 'semifinal' AND status = 'confirmed';
    IF COALESCE(array_length(semifinal_winners, 1), 0) <> 2 THEN
        RAISE EXCEPTION 'Semifinals cannot end in a draw';
    END IF;

    INSERT INTO public.championship_matches (
        event_id, stage, round_number, match_number, player_a_profile_id, player_b_profile_id
    ) VALUES (
        p_event_id, 'final', 1, 1, semifinal_winners[1], semifinal_winners[2]
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.review_championship_match_report(
    p_report_id UUID,
    p_accept BOOLEAN,
    p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    report public.championship_match_reports%ROWTYPE;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin role required';
    END IF;

    SELECT * INTO report
    FROM public.championship_match_reports
    WHERE id = p_report_id AND review_status = 'pending'
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending report not found';
    END IF;

    UPDATE public.championship_match_reports
    SET review_status = CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END,
        reviewed_by = auth.uid(),
        reviewed_at = NOW(),
        review_note = p_note
    WHERE id = p_report_id;

    IF p_accept THEN
        UPDATE public.championship_matches
        SET status = 'confirmed',
            winner_profile_id = report.winner_profile_id,
            is_draw = report.is_draw,
            confirmed_by = auth.uid(),
            confirmed_at = NOW()
        WHERE id = report.match_id AND status = 'awaiting_admin';
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Match is not awaiting admin review';
        END IF;
    ELSE
        UPDATE public.championship_matches
        SET status = 'scheduled',
            reported_winner_profile_id = NULL
        WHERE id = report.match_id AND status = 'awaiting_admin';
    END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.submit_minecraft_match_report(UUID, UUID, UUID, TEXT);

CREATE OR REPLACE FUNCTION public.submit_minecraft_match_report(
    p_player_a_uuid UUID,
    p_player_b_uuid UUID,
    p_winner_uuid UUID,
    p_is_draw BOOLEAN,
    p_battle_id TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    player_a_id UUID;
    player_b_id UUID;
    winner_id UUID;
    match_id UUID;
    report_id UUID;
    candidate_count INT;
BEGIN
    IF p_battle_id IS NULL OR length(p_battle_id) NOT BETWEEN 1 AND 128 THEN
        RAISE EXCEPTION 'Invalid battle ID';
    END IF;

    SELECT id INTO report_id
    FROM public.championship_match_reports
    WHERE source = 'minecraft' AND source_event_id = p_battle_id;
    IF FOUND THEN
        RETURN report_id;
    END IF;
    IF p_is_draw THEN
        RAISE EXCEPTION 'A knockout match must have a winner';
    END IF;

    SELECT profile_id INTO player_a_id
    FROM public.minecraft_accounts WHERE minecraft_uuid = p_player_a_uuid;
    SELECT profile_id INTO player_b_id
    FROM public.minecraft_accounts WHERE minecraft_uuid = p_player_b_uuid;
    SELECT profile_id INTO winner_id
    FROM public.minecraft_accounts WHERE minecraft_uuid = p_winner_uuid;

    IF player_a_id IS NULL OR player_b_id IS NULL
       OR winner_id IS NULL THEN
        RAISE EXCEPTION 'A Minecraft account is not linked to a WTI profile';
    END IF;
    IF player_a_id = player_b_id
       OR winner_id NOT IN (player_a_id, player_b_id) THEN
        RAISE EXCEPTION 'Battle participants or winner are invalid';
    END IF;

    SELECT COUNT(*) INTO candidate_count
    FROM public.championship_matches m
    JOIN public.championship_events e ON e.id = m.event_id
    WHERE m.status = 'scheduled'
      AND e.status = 'bracket_live'
      AND (
          (m.player_a_profile_id = player_a_id AND m.player_b_profile_id = player_b_id)
          OR (m.player_a_profile_id = player_b_id AND m.player_b_profile_id = player_a_id)
      );
    IF candidate_count <> 1 THEN
        RAISE EXCEPTION 'No unique scheduled championship match for these players';
    END IF;

    SELECT m.id INTO match_id
    FROM public.championship_matches m
    JOIN public.championship_events e ON e.id = m.event_id
    WHERE m.status = 'scheduled'
      AND e.status = 'bracket_live'
      AND (
          (m.player_a_profile_id = player_a_id AND m.player_b_profile_id = player_b_id)
          OR (m.player_a_profile_id = player_b_id AND m.player_b_profile_id = player_a_id)
      )
    LIMIT 1
    FOR UPDATE OF m;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Championship match is no longer scheduled';
    END IF;

    INSERT INTO public.championship_match_reports (
        match_id, winner_profile_id, is_draw, source, source_event_id
    ) VALUES (
        match_id, winner_id, p_is_draw, 'minecraft', p_battle_id
    ) RETURNING id INTO report_id;

    UPDATE public.championship_matches
    SET status = 'awaiting_admin', reported_winner_profile_id = winner_id
    WHERE id = match_id;

    RETURN report_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.generate_round_robin_matches(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_playoff_semifinals(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_championship_final(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_championship_match_report(UUID, BOOLEAN, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.submit_minecraft_match_report(UUID, UUID, UUID, BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_minecraft_match_report(UUID, UUID, UUID, BOOLEAN, TEXT) TO service_role;
