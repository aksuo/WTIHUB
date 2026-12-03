-- ==============================================================================
-- WTI SMP - SUPABASE SCHEMA & SECURITY POLICIES
-- Clean Architecture & Persona 5 Vibe Platform
-- ==============================================================================

-- 0. EXTENSIONS & ENUMS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('user', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE smp_status AS ENUM ('open', 'locked', 'coming_soon');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE week_status AS ENUM ('active', 'locked', 'finished');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ==============================================================================
-- 1. TABLES
-- ==============================================================================

-- 1.1 WTI ACCOUNTS. Passwords are stored only as salted scrypt hashes.
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    password_hash TEXT,
    role user_role DEFAULT 'user'::user_role NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 1.2 PUBLIC PROFILES (safe fields used by public pages)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    role user_role DEFAULT 'user'::user_role NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 1.3 Server-side sessions; only the token hash is stored.
CREATE TABLE IF NOT EXISTS public.user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 1.4 SMPS (Servidores do Hub)
CREATE TABLE IF NOT EXISTS public.smps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    status smp_status DEFAULT 'locked'::smp_status NOT NULL,
    is_featured BOOLEAN DEFAULT false NOT NULL,
    cover_image TEXT,
    display_order INT DEFAULT 0 NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 1.5 COBBLEMON WEEKS
CREATE TABLE IF NOT EXISTS public.cobblemon_weeks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    week_number INT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    level_cap INT NOT NULL CHECK (level_cap > 0 AND level_cap <= 100),
    status week_status DEFAULT 'locked'::week_status NOT NULL,
    art_url TEXT,
    rules JSONB DEFAULT '[]'::jsonb NOT NULL, -- Array de { title: string, description: string, category: string }
    allowed_things JSONB DEFAULT '[]'::jsonb NOT NULL, -- Array de { category: string, items: string[] }
    loot JSONB DEFAULT '{"champion":[],"runner_up":[],"third_place":[]}'::jsonb NOT NULL
        CHECK (jsonb_typeof(loot) = 'object'),
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    timer_started_at TIMESTAMPTZ,
    timer_ends_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 1.6 COBBLEMON PLAYERS (Roster por semana ou geral)
CREATE TABLE IF NOT EXISTS public.cobblemon_players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    week_id UUID REFERENCES public.cobblemon_weeks(id) ON DELETE CASCADE NOT NULL,
    points INT DEFAULT 0 NOT NULL,
    badges JSONB DEFAULT '[]'::jsonb NOT NULL, -- Array de badges conquistadas
    team JSONB DEFAULT '[]'::jsonb NOT NULL, -- Array de { species: string, nickname?: string, level: number, moves: string[], item?: string, ability?: string, sprite_url?: string }
    placement INT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_player_week UNIQUE (profile_id, week_id)
);

-- 1.7 COBBLEMON RESULTS (Resultados oficiais de torneios por semana)
CREATE TABLE IF NOT EXISTS public.cobblemon_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    week_id UUID REFERENCES public.cobblemon_weeks(id) ON DELETE CASCADE NOT NULL,
    player_id UUID REFERENCES public.cobblemon_players(id) ON DELETE CASCADE NOT NULL,
    position INT NOT NULL CHECK (position >= 1),
    points_earned INT DEFAULT 0 NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_week_position UNIQUE (week_id, position)
);

-- ==============================================================================
-- 2. INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_smps_status ON public.smps(status);
CREATE INDEX IF NOT EXISTS idx_smps_display_order ON public.smps(display_order ASC);
CREATE INDEX IF NOT EXISTS idx_cobblemon_weeks_status ON public.cobblemon_weeks(status);
CREATE INDEX IF NOT EXISTS idx_cobblemon_weeks_number ON public.cobblemon_weeks(week_number ASC);
CREATE INDEX IF NOT EXISTS idx_cobblemon_players_week ON public.cobblemon_players(week_id);
CREATE INDEX IF NOT EXISTS idx_cobblemon_players_profile ON public.cobblemon_players(profile_id);
CREATE INDEX IF NOT EXISTS idx_cobblemon_results_week ON public.cobblemon_results(week_id);

-- ==============================================================================
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ==============================================================================

-- Trigger para updated_at automático
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_smps_updated_at ON public.smps;
CREATE TRIGGER trg_smps_updated_at BEFORE UPDATE ON public.smps FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_cobblemon_weeks_updated_at ON public.cobblemon_weeks;
CREATE TRIGGER trg_cobblemon_weeks_updated_at BEFORE UPDATE ON public.cobblemon_weeks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_cobblemon_players_updated_at ON public.cobblemon_players;
CREATE TRIGGER trg_cobblemon_players_updated_at BEFORE UPDATE ON public.cobblemon_players FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Keep the safe public profile synchronized with the private account row.
CREATE OR REPLACE FUNCTION public.sync_profile_from_user()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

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

DROP TRIGGER IF EXISTS trg_users_sync_profile ON public.users;
CREATE TRIGGER trg_users_sync_profile
    AFTER INSERT OR UPDATE OF username, display_name, role ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.sync_profile_from_user();

-- Authenticated writes go through the Next.js API; Supabase JWT clients cannot
-- perform privileged writes with this custom-cookie login.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT FALSE;
$$;

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cobblemon_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cobblemon_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cobblemon_results ENABLE ROW LEVEL SECURITY;

-- 4.1 PROFILES POLICIES
DROP POLICY IF EXISTS "Profiles are visible publicly" ON public.profiles;
CREATE POLICY "Profiles são visíveis publicamente"
    ON public.profiles FOR SELECT
    USING (true);

REVOKE ALL ON TABLE public.users, public.user_sessions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.profiles FROM anon, authenticated;

-- 4.2 SMPS POLICIES
CREATE POLICY "SMPs são visíveis publicamente para leitura"
    ON public.smps FOR SELECT
    USING (true);

CREATE POLICY "Apenas admins podem inserir/alterar/remover SMPs"
    ON public.smps FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 4.3 COBBLEMON WEEKS POLICIES
CREATE POLICY "Semanas são públicas para visualização"
    ON public.cobblemon_weeks FOR SELECT
    USING (true);

CREATE POLICY "Apenas admins gerenciam semanas"
    ON public.cobblemon_weeks FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 4.4 COBBLEMON PLAYERS POLICIES
CREATE POLICY "Roster de jogadores visível publicamente"
    ON public.cobblemon_players FOR SELECT
    USING (true);

CREATE POLICY "Admins gerenciam dados e pontuações de todos os jogadores"
    ON public.cobblemon_players FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

REVOKE INSERT, UPDATE, DELETE ON TABLE public.cobblemon_players FROM anon, authenticated;

-- 4.5 COBBLEMON RESULTS POLICIES
CREATE POLICY "Resultados são públicos para visualização"
    ON public.cobblemon_results FOR SELECT
    USING (true);

CREATE POLICY "Apenas admins gerenciam resultados"
    ON public.cobblemon_results FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());
