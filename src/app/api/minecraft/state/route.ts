import { NextResponse } from 'next/server';
import { getBridgeAuthorizationError, readBridgeJson } from '@/lib/minecraft-bridge';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';

export const runtime = 'nodejs';

const WEEK_CAPS: Record<number, number> = {
  1: 20,
  2: 35,
  3: 50,
  4: 70,
};

export async function POST(request: Request) {
  const authorizationError = getBridgeAuthorizationError(request);
  if (authorizationError) return authorizationError;

  const parsed = await readBridgeJson(request);
  if (!parsed.ok) return parsed.response;

  const body = parsed.value as Record<string, unknown>;
  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const updates: {
    id: string;
    smp_started?: boolean;
    active_week?: number;
    active_level_cap?: number;
    enabled_generations?: Record<string, boolean>;
  } = { id: 'main' };

  if (typeof body.smpStarted === 'boolean') {
    updates.smp_started = body.smpStarted;
  }

  if (typeof body.activeWeek === 'number' && Number.isInteger(body.activeWeek) && body.activeWeek >= 1 && body.activeWeek <= 4) {
    updates.active_week = body.activeWeek;
    updates.active_level_cap = WEEK_CAPS[body.activeWeek] ?? 20;

    const { data: weeks } = await supabase.from('cobblemon_weeks').select('id, week_number');
    for (const wk of weeks ?? []) {
      await supabase
        .from('cobblemon_weeks')
        .update({
          status:
            wk.week_number === body.activeWeek
              ? 'active'
              : wk.week_number < body.activeWeek
                ? 'finished'
                : 'locked',
        })
        .eq('id', wk.id);
    }
  }

  if (body.enabledGenerations && typeof body.enabledGenerations === 'object' && !Array.isArray(body.enabledGenerations)) {
    const cleanGens: Record<string, boolean> = {};
    for (let g = 1; g <= 9; g++) {
      const key = `gen${g}`;
      cleanGens[key] = Boolean((body.enabledGenerations as Record<string, unknown>)[key]);
    }
    updates.enabled_generations = cleanGens;
  }

  const { error } = await supabase.from('minecraft_server_state').upsert(updates);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, updated: updates });
}
