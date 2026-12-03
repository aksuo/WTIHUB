UPDATE public.smps
SET
    metadata = (metadata - 'server_ip') || jsonb_build_object('serverIp', 'enx-ext-10.enx.host:10139'),
    updated_at = TIMEZONE('utc'::text, NOW())
WHERE slug = 'cobblemon';
