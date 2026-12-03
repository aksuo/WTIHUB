-- ==============================================================================
-- WTI HUB - MINECRAFT SERVER STATE & REALTIME SYNC
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.minecraft_server_state (
    id TEXT PRIMARY KEY DEFAULT 'main',
    smp_started BOOLEAN NOT NULL DEFAULT false,
    active_week SMALLINT NOT NULL DEFAULT 1 CHECK (active_week BETWEEN 1 AND 4),
    active_level_cap SMALLINT NOT NULL DEFAULT 20 CHECK (active_level_cap IN (20, 35, 50, 70)),
    enabled_generations JSONB NOT NULL DEFAULT '{
        "gen1": false,
        "gen2": false,
        "gen3": false,
        "gen4": false,
        "gen5": false,
        "gen6": false,
        "gen7": false,
        "gen8": false,
        "gen9": false
    }'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.minecraft_server_state (id)
VALUES ('main')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.minecraft_server_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Minecraft server state is public" ON public.minecraft_server_state;
CREATE POLICY "Minecraft server state is public"
    ON public.minecraft_server_state FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Admins manage minecraft server state" ON public.minecraft_server_state;
CREATE POLICY "Admins manage minecraft server state"
    ON public.minecraft_server_state FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS trg_minecraft_server_state_updated_at ON public.minecraft_server_state;
CREATE TRIGGER trg_minecraft_server_state_updated_at
    BEFORE UPDATE ON public.minecraft_server_state
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Ensure realtime replication is enabled for live bracket & week updates
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE
        public.cobblemon_weeks,
        public.championship_events,
        public.championship_matches,
        public.minecraft_live_teams,
        public.minecraft_server_state;
EXCEPTION
    WHEN duplicate_object THEN null;
    WHEN undefined_object THEN null;
END $$;
