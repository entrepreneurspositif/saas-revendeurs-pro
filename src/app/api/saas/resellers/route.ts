import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authError = requireAdmin(req);
    if (authError) return authError;

    const tenants = await prisma.tenant.findMany({
      include: {
        plan: true,
        orders: {
          select: {
            id: true,
            totalAmount: true,
            profitMargin: true,
            resellerProfit: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedTenants = tenants.map((t) => {
      const completedOrders = t.orders.filter((o) => o.status === 'COMPLETED');
      const totalTurnover = completedOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      const totalResellerProfit = completedOrders.reduce((sum, o) => sum + (o.resellerProfit || 0), 0);

      return {
        id: t.id,
        email: t.email,
        name: t.name,
        subdomain: t.subdomain,
        customDomain: t.customDomain,
        storeName: t.storeName,
        planId: t.planId,
        planName: t.plan?.name || t.planId,
        planDiscount: t.plan?.marginDiscountPercent || 0,
        planStatus: t.planStatus,
        planExpiresAt: t.planExpiresAt,
        walletBalance: t.walletBalance,
        totalEarnings: t.totalEarnings || totalResellerProfit,
        totalTurnover: parseFloat(totalTurnover.toFixed(2)),
        ordersCount: t.orders.length,
        completedOrdersCount: completedOrders.length,
        isActive: t.isActive,
        emailVerified: Boolean(t.emailVerified),
        emailVerificationCode: t.emailVerificationCode,
        emailVerifiedAt: t.emailVerifiedAt,
        createdAt: t.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      resellers: formattedTenants,
    });
  } catch (error: any) {
    console.error('Error fetching resellers:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const authError = requireAdmin(req);
    if (authError) return authError;

    const body = await req.json();
    const { id, planId, planStatus, isActive, walletBalanceAdjustment, password } = body;

    if (!id) {
      return NextResponse.json({ success: false, message: 'ID revendeur requis' }, { status: 400 });
    }

    const updateData: any = {};

    if (password && String(password).trim().length >= 6) {
      updateData.password = String(password).trim();
    }

    if (planId) {
      const planExists = await prisma.saasPlan.findUnique({ where: { id: planId } });
      if (!planExists) {
        return NextResponse.json({ success: false, message: 'Plan inexistant' }, { status: 400 });
      }
      updateData.planId = planId;
    }

    if (planStatus !== undefined) {
      updateData.planStatus = planStatus;
    }

    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }

    if (body.emailVerified !== undefined) {
      updateData.emailVerified = Boolean(body.emailVerified);
      if (body.emailVerified) {
        updateData.emailVerifiedAt = new Date();
        updateData.emailVerificationCode = null;
        updateData.emailVerificationExpiresAt = null;
      }
    }

    if (walletBalanceAdjustment !== undefined && !isNaN(Number(walletBalanceAdjustment))) {
      const amount = Number(walletBalanceAdjustment);
      updateData.walletBalance = { increment: amount };
    }

    const updated = await prisma.tenant.update({
      where: { id },
      data: updateData,
      include: { plan: true },
    });

    return NextResponse.json({
      success: true,
      message: 'Revendeur mis à jour avec succès',
      reseller: updated,
    });
  } catch (error: any) {
    console.error('Error updating reseller:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authError = requireAdmin(req);
    if (authError) return authError;

    const { searchParams } = new URL(req.url);
    const queryId = searchParams.get('id')?.trim();
    const body = await req.json().catch(() => ({}));
    const id = queryId || body?.id;

    if (!id) {
      return NextResponse.json({ success: false, message: 'ID revendeur requis' }, { status: 400 });
    }

    const existing = await prisma.tenant.findUnique({
      where: { id },
      select: { id: true, name: true, subdomain: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, message: 'Boutique introuvable' }, { status: 404 });
    }

    await prisma.tenant.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: `La boutique "${existing.name}" (${existing.subdomain}) a été supprimée définitivement.`,
    });
  } catch (error: any) {
    console.error('Error deleting reseller:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
