ALTER TABLE public.cobblemon_weeks
    ADD COLUMN IF NOT EXISTS timer_started_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS timer_ends_at TIMESTAMPTZ;

UPDATE public.users
SET role = 'admin'
WHERE lower(username) = 'fritz'
  AND role <> 'admin';

INSERT INTO public.profiles (id, username, display_name, avatar_url, role)
SELECT
    id,
    username,
    display_name,
    CASE lower(username)
        WHEN 'fritz' THEN '/images/sprites/fritz.png'
        WHEN 'gabriel' THEN '/images/sprites/gabriel.png'
        WHEN 'ju' THEN '/images/sprites/ju.png'
        WHEN 'pedrao' THEN '/images/sprites/pedrao.png'
        WHEN 'raziel' THEN '/images/sprites/raziel.png'
        WHEN 'toiso' THEN '/images/sprites/toisao.png'
        WHEN 'toisao' THEN '/images/sprites/toisao.png'
    END,
    role
FROM public.users
WHERE lower(username) IN ('fritz', 'gabriel', 'ju', 'pedrao', 'raziel', 'toiso', 'toisao')
ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    display_name = EXCLUDED.display_name,
    avatar_url = COALESCE(profiles.avatar_url, EXCLUDED.avatar_url),
    role = EXCLUDED.role;

CREATE OR REPLACE FUNCTION public.sync_profile_from_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_avatar_url TEXT;
BEGIN
    v_avatar_url := CASE lower(NEW.username)
        WHEN 'fritz' THEN '/images/sprites/fritz.png'
        WHEN 'gabriel' THEN '/images/sprites/gabriel.png'
        WHEN 'ju' THEN '/images/sprites/ju.png'
        WHEN 'pedrao' THEN '/images/sprites/pedrao.png'
        WHEN 'raziel' THEN '/images/sprites/raziel.png'
        WHEN 'toiso' THEN '/images/sprites/toisao.png'
        WHEN 'toisao' THEN '/images/sprites/toisao.png'
        ELSE NULL
    END;

    INSERT INTO public.profiles (id, username, display_name, avatar_url, role)
    VALUES (NEW.id, NEW.username, NEW.display_name, v_avatar_url, NEW.role)
    ON CONFLICT (id) DO UPDATE SET
        username = EXCLUDED.username,
        display_name = EXCLUDED.display_name,
        role = EXCLUDED.role;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_sync_profile ON public.users;
CREATE TRIGGER trg_users_sync_profile
    AFTER INSERT OR UPDATE OF username, display_name, role ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.sync_profile_from_user();

CREATE OR REPLACE FUNCTION public.start_active_cobblemon_week_timer(p_admin_id UUID)
RETURNS TABLE (
    week_number INTEGER,
    timer_started_at TIMESTAMPTZ,
    timer_ends_at TIMESTAMPTZ,
    already_started BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_week public.cobblemon_weeks%ROWTYPE;
    v_already_started BOOLEAN;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.users WHERE id = p_admin_id AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'forbidden';
    END IF;

    SELECT * INTO v_week
    FROM public.cobblemon_weeks
    WHERE status = 'active'
    ORDER BY week_number
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'no_active_week';
    END IF;

    v_already_started := v_week.timer_started_at IS NOT NULL;
    IF NOT v_already_started THEN
        UPDATE public.cobblemon_weeks
        SET timer_started_at = NOW(),
            timer_ends_at = NOW() + INTERVAL '7 days'
        WHERE id = v_week.id
        RETURNING * INTO v_week;
    ELSIF v_week.timer_ends_at IS NULL THEN
        UPDATE public.cobblemon_weeks
        SET timer_ends_at = v_week.timer_started_at + INTERVAL '7 days'
        WHERE id = v_week.id
        RETURNING * INTO v_week;
    END IF;

    RETURN QUERY
    SELECT v_week.week_number, v_week.timer_started_at, v_week.timer_ends_at, v_already_started;
END;
$$;

REVOKE ALL ON FUNCTION public.start_active_cobblemon_week_timer(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_active_cobblemon_week_timer(UUID) TO service_role;
