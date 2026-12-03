import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!createSupabaseServiceClient()) {
    return NextResponse.json({ configured: false, user: null }, { status: 503 });
  }
  const user = await getCurrentUser();
  return NextResponse.json({ configured: true, user }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
