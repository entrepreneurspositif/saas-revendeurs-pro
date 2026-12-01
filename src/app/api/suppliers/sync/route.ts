import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';
import { getSyncState, triggerBackgroundSync } from '@/lib/catalogSync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { supplierId } = await req.json().catch(() => ({ supplierId: null }));
    const res = await triggerBackgroundSync(supplierId);

    return NextResponse.json({
      success: true,
      isSyncing: true,
      status: res.alreadyRunning ? 'RUNNING' : 'STARTED',
      message: res.message,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const state = await getSyncState();
    const lastSync = await prisma.setting.findUnique({
      where: { key: 'last_supplier_sync_timestamp' },
    });

    return NextResponse.json({
      success: true,
      isSyncing: state.isSyncing,
      message: state.message,
      lastSyncedAt: lastSync?.value ? new Date(Number(lastSync.value)).toISOString() : null,
      result: state.result || null,
      error: state.error || null,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
