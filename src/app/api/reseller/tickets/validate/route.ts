import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSupplierDriver } from '@/lib/suppliers/factory';
import { sendResellerOrderNotificationEmail } from '@/lib/mail';
import { sendTelegramNotification } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const sessionToken = req.cookies.get('reseller_session')?.value;
    if (!sessionToken) {
      return NextResponse.json({ success: false, message: 'Non authentifié' }, { status: 401 });
    }

    const { orderId, ticketCode, manualCredentials } = await req.json();

    if (!orderId && !ticketCode) {
      return NextResponse.json(
        { success: false, message: 'ID de commande ou code ticket requis' },
        { status: 400 }
      );
    }

    const whereClause: any = orderId ? { id: orderId } : { ticketCode };

    const order = await prisma.order.findUnique({
      where: whereClause,
      include: {
        tenant: true,
        user: true,
        product: {
          include: {
            activeSupplierProduct: {
              include: { supplier: true },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ success: false, message: 'Ticket introuvable' }, { status: 404 });
    }

    // Verify ownership: only the reseller who owns this store can validate it!
    if (order.tenantId !== sessionToken) {
      return NextResponse.json(
        { success: false, message: 'Vous n\'êtes pas autorisé à valider ce ticket' },
        { status: 403 }
      );
    }

    if (order.status === 'COMPLETED') {
      return NextResponse.json({
        success: true,
        message: 'Ce ticket a déjà été validé et livré !',
        deliveredCredentials: order.deliveredCredentials,
      });
    }

    let credentialsStr = '';
    let supplierRef: string | null = null;
    let suppProd = order.product?.activeSupplierProduct;
    let supplierName = 'Fournisseur direct';

    if (manualCredentials && typeof manualCredentials === 'string' && manualCredentials.trim()) {
      // Reseller manually provided the delivered credentials
      credentialsStr = manualCredentials.trim();
    } else {
      // Automated supplier purchase
      if (!suppProd || !suppProd.supplier) {
        return NextResponse.json(
          { success: false, message: 'Aucun fournisseur actif configuré pour ce produit. Vous pouvez toutefois saisir les identifiants manuellement pour valider le ticket.' },
          { status: 400 }
        );
      }

      const supplier = suppProd.supplier;
      supplierName = supplier.name;

      // SECURITY: Reseller must pay the wholesale cost from their wallet before triggering a real supplier purchase
      const wholesaleCost = Math.max(
        0,
        Number(
          order.totalAmount > 0
            ? order.totalAmount - (order.resellerProfit || 0)
            : (suppProd.costPrice || 0) * (order.quantity || 1)
        )
      );

      if (wholesaleCost > 0) {
        const debitRes = await prisma.tenant.updateMany({
          where: {
            id: sessionToken,
            walletBalance: { gte: wholesaleCost },
          },
          data: {
            walletBalance: { decrement: wholesaleCost },
          },
        });

        if (debitRes.count === 0) {
          return NextResponse.json(
            {
              success: false,
              message: `Solde portefeuille revendeur insuffisant pour déclencher l'achat fournisseur ($${wholesaleCost.toFixed(2)} requis). Utilisez le paiement en ligne client ou saisissez des identifiants manuels.`,
            },
            { status: 402 }
          );
        }
      }

      // Trigger purchase from supplier
      const driver = createSupplierDriver(supplier);
      const attemptKey = order.idempotencyKey
        ? `${order.idempotencyKey}-res-${Date.now()}`
        : `ord-res-${Date.now()}`;

      const purchaseRes = await driver.purchase({
        productId: suppProd.externalId,
        quantity: order.quantity,
        idempotencyKey: attemptKey,
        customerAccounts: order.customerAccounts || undefined,
      });

      if (!purchaseRes.success) {
        // Refund wholesale cost to reseller wallet if supplier purchase failed
        if (wholesaleCost > 0) {
          await prisma.tenant.update({
            where: { id: sessionToken },
            data: { walletBalance: { increment: wholesaleCost } },
          }).catch(console.error);
        }
        const isOutOfStock = purchaseRes.isOutOfStock || /stock|exceeds available stock|rupture/i.test(purchaseRes.message || '');
        if (isOutOfStock && suppProd) {
          await prisma.supplierProduct.update({
            where: { id: suppProd.id },
            data: { stock: 0, isAvailable: false },
          }).catch(console.error);
        }

        await prisma.order.update({
          where: { id: order.id },
          data: {
            errorMessage: purchaseRes.message || 'Échec de commande fournisseur',
          },
        });

        return NextResponse.json(
          {
            success: false,
            message: isOutOfStock
              ? `Rupture de stock chez le fournisseur (${supplier.name}) : ce produit est épuisé chez le grossiste (${purchaseRes.message}). Le stock a été actualisé à 0. Vous pouvez saisir les identifiants manuellement si vous disposez d'un compte de remplacement.`
              : `Échec d'achat auprès du fournisseur (${supplier.name}): ${purchaseRes.message}. Vous pouvez saisir les identifiants manuellement si vous disposez d'un compte de remplacement.`,
          },
          { status: isOutOfStock ? 400 : 500 }
        );
      }

      credentialsStr =
        typeof purchaseRes.deliveredCredentials === 'object'
          ? JSON.stringify(purchaseRes.deliveredCredentials, null, 2)
          : String(purchaseRes.deliveredCredentials || 'Livré avec succès');
      supplierRef = purchaseRes.orderRef || null;
    }

    // Atomic status transition lock: only one execution can transition from non-COMPLETED to COMPLETED
    const atomicLock = await prisma.order.updateMany({
      where: {
        id: order.id,
        status: { not: 'COMPLETED' },
      },
      data: {
        status: 'COMPLETED',
        deliveredCredentials: credentialsStr,
        supplierOrderRef: supplierRef,
      },
    });

    if (atomicLock.count === 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'Ce ticket a déjà été validé par une autre requête.',
        },
        { status: 409 }
      );
    }

    const updatedOrder = await prisma.order.findUnique({
      where: { id: order.id },
    });

    // Notify Super Admin on Telegram whenever a reseller triggers a supplier validation
    if (!manualCredentials?.trim()) {
      const wholesaleCostPaid = Math.max(
        0,
        Number(order.totalAmount - (order.resellerProfit || 0))
      );
      sendTelegramNotification({
        title: `Validation Revendeur (${order.tenant?.storeName || sessionToken})`,
        ticketCode: order.ticketCode || undefined,
        orderId: order.id,
        type: 'ORDER',
        details: `${order.productTitle} (x${order.quantity}) via ${supplierName}`,
        amount: `$${wholesaleCostPaid.toFixed(2)}`,
        storeName: order.tenant?.storeName,
        storeSubdomain: order.tenant?.subdomain,
        tenantId: order.tenantId || undefined,
      }).catch(console.error);
    }

    // Decrement supplier stock if supplier product exists
    if (suppProd?.id) {
      await prisma.supplierProduct.update({
        where: { id: suppProd.id },
        data: {
          stock: { decrement: order.quantity },
          sold: { increment: order.quantity },
        },
      });
    }

    // Send email order confirmation to reseller if email notification enabled
    if (order.tenant?.email && order.tenant.notifyEmailOnOrder !== false) {
      await sendResellerOrderNotificationEmail({
        to: order.tenant.email,
        name: order.tenant.name,
        storeName: order.tenant.storeName,
        productName: order.productTitle || order.product?.title || 'Abonnement',
        amount: `$${(order.totalAmount || order.unitSellingPrice || 0).toFixed(2)} USD`,
        customerName: order.user?.name,
        customerEmail: order.user?.email,
        ticketCode: order.ticketCode,
      }).catch((err) => console.error('Reseller Email notification error:', err));
    }

    return NextResponse.json({
      success: true,
      orderId: updatedOrder?.id || order.id,
      ticketCode: updatedOrder?.ticketCode || order.ticketCode,
      deliveredCredentials: credentialsStr,
      profitCredited: order.resellerProfit,
      message: `Ticket validé avec succès ! Les identifiants ont été assignés (${supplierName}) et votre bénéfice (+${order.resellerProfit.toFixed(2)}$) a été crédité.`,
    });
  } catch (error: any) {
    console.error('Error validating reseller ticket:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
