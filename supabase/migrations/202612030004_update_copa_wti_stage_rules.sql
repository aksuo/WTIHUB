UPDATE public.cobblemon_weeks AS cw
SET
    title = stage.title,
    rules = stage.rules
FROM (
    VALUES
        (
            1,
            'Copa WTI — Etapa 1',
            '[
                {"title": "Level Cap: 20", "description": "O limite de nível desta etapa é 20. Capturar Pokémon acima do cap continua permitido.", "category": "Progressão"}
            ]'::jsonb
        ),
        (
            2,
            'Copa WTI — Etapa 2',
            '[
                {"title": "Level Cap: 35", "description": "O limite de nível desta etapa é 35. Capturar Pokémon acima do cap continua permitido.", "category": "Progressão"},
                {"title": "Sem espécies repetidas no time", "description": "Cada espécie de Pokémon pode aparecer apenas uma vez na equipe.", "category": "Equipe"}
            ]'::jsonb
        ),
        (
            3,
            'Copa WTI — Etapa 3',
            '[
                {"title": "Level Cap: 50", "description": "O limite de nível desta etapa é 50. Capturar Pokémon acima do cap continua permitido.", "category": "Progressão"},
                {"title": "Sem espécies repetidas no time", "description": "Cada espécie de Pokémon pode aparecer apenas uma vez na equipe.", "category": "Equipe"},
                {"title": "No máximo uma Mega Evolução", "description": "A equipe pode ter no máximo um Pokémon Mega.", "category": "Mega Evolução"}
            ]'::jsonb
        ),
        (
            4,
            'Copa WTI — Etapa 4',
            '[
                {"title": "Level Cap: 70", "description": "O limite de nível desta etapa é 70. Capturar Pokémon acima do cap continua permitido.", "category": "Progressão"},
                {"title": "Sem espécies repetidas no time", "description": "Cada espécie de Pokémon pode aparecer apenas uma vez na equipe.", "category": "Equipe"},
                {"title": "No máximo uma Mega Evolução", "description": "A equipe pode ter no máximo um Pokémon Mega.", "category": "Mega Evolução"},
                {"title": "No máximo um lendário no time", "description": "A equipe pode ter no máximo um Pokémon lendário.", "category": "Equipe"}
            ]'::jsonb
        )
) AS stage(week_number, title, rules)
WHERE cw.week_number = stage.week_number;
