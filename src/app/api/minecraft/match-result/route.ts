import { NextResponse } from 'next/server';
import {
  getBridgeAuthorizationError,
  parseMatchResultPayload,
  readBridgeJson,
} from '@/lib/minecraft-bridge';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const authorizationError = getBridgeAuthorizationError(request);
  if (authorizationError) return authorizationError;

  const parsedBody = await readBridgeJson(request);
  if (!parsedBody.ok) return parsedBody.response;

  const result = parseMatchResultPayload(parsedBody.value);
  if (!result) {
    return NextResponse.json(
      { error: 'invalid_match_result_payload' },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const { data: reportId, error } = await supabase.rpc('submit_minecraft_match_report', {
    p_player_a_uuid: result.playerAUuid,
    p_player_b_uuid: result.playerBUuid,
    p_winner_uuid: result.winnerUuid,
    p_is_draw: result.isDraw,
    p_battle_id: result.battleId,
  });

  if (error) {
    if (error.message.includes('not linked')) {
      return NextResponse.json({ error: 'minecraft_account_not_linked' }, { status: 409 });
    }
    if (error.message.includes('scheduled') || error.message.includes('unique')) {
      return NextResponse.json({ error: 'match_not_schedulable' }, { status: 409 });
    }

    console.error('Failed to submit Minecraft championship result:', error);
    return NextResponse.json({ error: 'match_report_failed' }, { status: 502 });
  }

  return NextResponse.json({ reportId, status: 'awaiting_admin' }, { status: 202 });
}
