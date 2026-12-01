import { NextRequest, NextResponse } from 'next/server';
import { triggerBackgroundSync, getSyncState } from '@/lib/catalogSync';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

function isAuthorizedCron(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get('authorization') || '';
    const { searchParams } = new URL(req.url);
    const querySecret = searchParams.get('secret') || '';
    if (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret) {
      return true;
    }
  }
  return requireAdmin(req) === null;
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ success: false, message: 'Non autorisé' }, { status: 401 });
  }

  const res = await triggerBackgroundSync();
  const state = await getSyncState();
  return NextResponse.json({
    success: true,
    ...res,
    isSyncing: state.isSyncing,
  });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
