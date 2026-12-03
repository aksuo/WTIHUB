-- ==============================================================================
-- WTI SMP - SEED DATA INICIAL
-- ==============================================================================

-- 1. SMPs Iniciais
INSERT INTO public.smps (slug, name, description, status, is_featured, cover_image, display_order, metadata)
VALUES
(
    'cobblemon',
    'Cobblemon WTI Championship',
    'SMP de Cobblemon com progressão semanal em Kanto e campeonatos de batalha singles 6v6.',
    'open',
    true,
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    1,
    '{"version": "1.21.1", "loader": "Fabric", "server_ip": "cobblemon.wti.gg"}'::jsonb
),
(
    'fritz',
    'Modpack do Fritz (Hardcore Tech)',
    'Sobrevivência brutal com foco em automação GregTech/Create e exploração espacial extrema. Temporada 3 em preparação.',
    'locked',
    false,
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
    2,
    '{"estimated_release": "Temporada 3 - Em breve"}'::jsonb
),
(
    'sano',
    'Modpack do Sano (RPG & Magic)',
    'Mundo de fantasia obscura, dungeons colossais, chefes customizados e sistema de classes e magia avançada.',
    'locked',
    false,
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    3,
    '{"estimated_release": "Temporada 2 - Em breve"}'::jsonb
)
ON CONFLICT (slug) DO UPDATE 
SET name = EXCLUDED.name, description = EXCLUDED.description, status = EXCLUDED.status;

-- 2. WTI accounts. Password hashes are assigned locally with `npm run seed:users`;
-- this seed never stores or prints plaintext passwords.
INSERT INTO public.users (username, display_name, role)
VALUES
    ('raziel', 'Raziel', 'user'),
    ('gabriel', 'Gabriel', 'user'),
    ('toiso', 'Toiso', 'user'),
    ('ju', 'Ju', 'user'),
    ('fritz', 'Fritz', 'admin'),
    ('pedrao', 'Pedrão', 'user')
ON CONFLICT (username) DO UPDATE
SET display_name = EXCLUDED.display_name;

UPDATE public.users SET role = 'admin' WHERE lower(username) = 'fritz';

-- 3. Semanas do Cobblemon
INSERT INTO public.cobblemon_weeks (week_number, title, level_cap, status, art_url, rules, allowed_things, loot, start_date, end_date)
VALUES
(
    1,
    'Kanto — Cap 20',
    20,
    'active',
    'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
    '[
        {"title": "Cap semanal: 20", "description": "Pokémon acima do cap podem ser capturados; o limite regula a progressão semanal.", "category": "Progressão"},
        {"title": "Região inicial: Kanto", "description": "A temporada começa com espécies da Gen 1.", "category": "Região"},
        {"title": "Batalhas singles 6v6", "description": "Cada treinador usa sua equipe completa de seis Pokémon; sem duplas.", "category": "Campeonato"}
    ]'::jsonb,
    '[]'::jsonb,
    '{"champion":[{"item":"cobblemon:poke_ball","count":8}],"runner_up":[{"item":"cobblemon:poke_ball","count":5}],"third_place":[{"item":"cobblemon:poke_ball","count":3}]}'::jsonb,
    NULL,
    NULL
),
(
    2,
    'Kanto — Cap 35',
    35,
    'locked',
    'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80',
    '[
        {"title": "Cap semanal: 35", "description": "O limite semanal sobe para 35.", "category": "Progressão"},
        {"title": "Batalhas singles 6v6", "description": "Cada treinador usa sua equipe completa de seis Pokémon; sem duplas.", "category": "Campeonato"}
    ]'::jsonb,
    '[]'::jsonb,
    '{"champion":[{"item":"cobblemon:great_ball","count":5}],"runner_up":[{"item":"cobblemon:great_ball","count":3}],"third_place":[{"item":"cobblemon:great_ball","count":2}]}'::jsonb,
    NULL,
    NULL
),
(
    3,
    'Kanto — Cap 50',
    50,
    'locked',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    '[
        {"title": "Cap semanal: 50", "description": "O limite semanal sobe para 50.", "category": "Progressão"},
        {"title": "Batalhas singles 6v6", "description": "Cada treinador usa sua equipe completa de seis Pokémon; sem duplas.", "category": "Campeonato"}
    ]'::jsonb,
    '[]'::jsonb,
    '{"champion":[{"item":"cobblemon:ultra_ball","count":3},{"item":"cobblemon:exp_candy_m","count":2}],"runner_up":[{"item":"cobblemon:ultra_ball","count":2}],"third_place":[{"item":"cobblemon:hyper_potion","count":1}]}'::jsonb,
    NULL,
    NULL
),
(
    4,
    'Kanto — Cap 70',
    70,
    'locked',
    'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
    '[
        {"title": "Cap semanal: 70", "description": "O limite semanal sobe para 70.", "category": "Progressão"},
        {"title": "Batalhas singles 6v6", "description": "Cada treinador usa sua equipe completa de seis Pokémon; sem duplas.", "category": "Campeonato"}
    ]'::jsonb,
    '[]'::jsonb,
    '{"champion":[{"item":"cobblemon:master_ball","count":1}],"runner_up":[{"item":"cobblemon:exp_candy_m","count":5}],"third_place":[{"item":"cobblemon:ultra_ball","count":3}]}'::jsonb,
    NULL,
    NULL
)
ON CONFLICT (week_number) DO UPDATE
SET loot = EXCLUDED.loot;
