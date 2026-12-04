import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSupplierDriver } from '@/lib/suppliers/factory';
import { sendTelegramNotification } from '@/lib/telegram';
import { provisionOtpOrderOnPayment } from '@/lib/onlinesim';
import { getAllPaymentMethods } from '@/lib/payment-methods';

export const dynamic = 'force-dynamic';

function extractTicketCode(data: any): string {
  const direct =
    data.custom_id ||
    data.customId ||
    data.custom_info ||
    data.customInfo ||
    data.ticketCode ||
    data.ticket_code ||
    data.order_id ||
    data.orderId ||
    data.reference ||
    data.ref ||
    data.crypted_data ||
    data.transaction_id ||
    '';

  if (direct && String(direct).trim()) {
    const cleanDirect = String(direct).trim();
    if (/^TK-[\w-]+$/i.test(cleanDirect)) {
      return cleanDirect;
    }
  }

  const jsonStr = JSON.stringify(data || {});
  const match = jsonStr.match(/TK-[A-Z0-9]+/i);
  if (match) {
    return match[0].toUpperCase();
  }

  return String(direct).trim();
}

function isBrowserRequest(req: NextRequest): boolean {
  const accept = req.headers.get('accept') || '';
  const secFetchDest = req.headers.get('sec-fetch-dest') || '';
  const userAgent = req.headers.get('user-agent') || '';

  return (
    req.method === 'GET' ||
    accept.includes('text/html') ||
    secFetchDest === 'document' ||
    /mozilla|chrome|safari|iphone|android|edge/i.test(userAgent)
  );
}

async function processCallback(req: NextRequest) {
  const host = req.headers.get('host') || 'abonnementspro.com';
  const protocol = host.includes('localhost') ? 'http' : 'https';
  const baseUrl = `${protocol}://${host}`;
  const isBrowser = isBrowserRequest(req);

  const data: Record<string, any> = {};

  const url = new URL(req.url);
  url.searchParams.forEach((value, key) => {
    data[key] = value;
  });

  if (req.method === 'POST') {
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const jsonBody = await req.json().catch(() => ({}));
      Object.assign(data, jsonBody);
    } else if (contentType.includes('form') || contentType.includes('multipart')) {
      const formData = await req.formData().catch(() => null);
      if (formData) {
        formData.forEach((value, key) => {
          data[key] = value;
        });
      }
    } else {
      const jsonBody = await req.json().catch(() => ({}));
      Object.assign(data, jsonBody);
    }
  }

  const ticketCode = extractTicketCode(data);

  const methods = await getAllPaymentMethods();
  if (!methods.custom?.enabled) {
    if (isBrowser) {
      return NextResponse.redirect(`${baseUrl}/?lookup=true`);
    }
    return NextResponse.json({ success: false, message: 'Passerelle désactivée' }, { status: 403 });
  }

  const webhookSecret = process.env.CUSTOM_GATEWAY_SECRET;
  const providedSecret = req.headers.get('x-webhook-secret') || data.secret || data.token || '';
  const hasValidSecret = webhookSecret ? providedSecret === webhookSecret : req.method === 'POST';

  const rawStatus = String(
    data.status || data.transaction_status || data.code || data.state || ''
  ).toUpperCase();
  const validSuccessStatuses = ['SUCCESS', 'SUCCESSFUL', 'PAID', 'ACCEPTED', 'COMPLETED', 'APPROVED', '00', '200'];
  const isSuccessful = hasValidSecret && (validSuccessStatuses.includes(rawStatus) || data.status === true);

  if (!ticketCode) {
    if (isBrowser) {
      return NextResponse.redirect(`${baseUrl}/?lookup=true`);
    }
    return NextResponse.json({ success: false, message: 'Identifiant ticket manquant' }, { status: 400 });
  }

  // 1. CHECK STANDARD PRODUCT ORDER
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ ticketCode }, { id: ticketCode }],
    },
    include: {
      product: {
        include: {
          activeSupplierProduct: {
            include: { supplier: true },
          },
        },
      },
      tenant: true,
    },
  });

  if (order) {
    if (order.status !== 'COMPLETED' && isSuccessful) {
      const suppProd = order.product?.activeSupplierProduct;

      if (suppProd && suppProd.supplier && suppProd.supplier.isActive) {
        const supplier = suppProd.supplier;
        const driver = createSupplierDriver(supplier);

        const attemptKey = order.idempotencyKey
          ? `${order.idempotencyKey}-gw-${Date.now()}`
          : `ord-gateway-${Date.now()}`;

        const purchaseRes = await driver.purchase({
          productId: suppProd.externalId,
          quantity: order.quantity,
          idempotencyKey: attemptKey,
          customerAccounts: order.customerAccounts || undefined,
        });

        if (purchaseRes.success) {
          const creds =
            typeof purchaseRes.deliveredCredentials === 'object'
              ? JSON.stringify(purchaseRes.deliveredCredentials, null, 2)
              : String(purchaseRes.deliveredCredentials || 'Livré avec succès via Passerelle Partenaire');

          await prisma.order.update({
            where: { id: order.id },
            data: {
              status: 'COMPLETED',
              deliveredCredentials: creds,
              supplierOrderRef: purchaseRes.orderRef,
            },
          });

          await prisma.supplierProduct.update({
            where: { id: suppProd.id },
            data: {
              stock: { decrement: order.quantity },
              sold: { increment: order.quantity },
            },
          });

          // Credit reseller profit to their wallet
          if (order.tenantId && order.resellerProfit > 0) {
            await prisma.tenant.update({
              where: { id: order.tenantId },
              data: {
                walletBalance: { increment: order.resellerProfit },
                totalEarnings: { increment: order.resellerProfit },
              },
            });
          }
        } else {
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
              status: 'PENDING_PAYMENT',
              errorMessage: isOutOfStock
                ? `Paiement validé mais rupture de stock chez le fournisseur (${purchaseRes.message}). Veuillez livrer manuellement ou contacter le support.`
                : `Paiement Passerelle reçu mais erreur fournisseur: ${purchaseRes.message}`,
            },
          });
        }
      } else {
        // Exclusive product or automated Method
        const isMethodOrAuto =
          order.product?.deliveryType === 'AUTOMATIC' ||
          order.product?.category === 'Méthode' ||
          Boolean(order.product?.methodContent);

        const autoCreds =
          isMethodOrAuto && order.product?.methodContent
            ? order.product.methodContent
            : isMethodOrAuto
            ? 'Méthode validée avec succès. Vos accès ont été débloqués.'
            : 'Produit exclusif validé. Vos accès vous seront transmis.';

        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'COMPLETED',
            deliveredCredentials: autoCreds,
          },
        });

        // Credit reseller profit to their wallet
        if (order.tenantId && order.resellerProfit > 0) {
          await prisma.tenant.update({
            where: { id: order.tenantId },
            data: {
              walletBalance: { increment: order.resellerProfit },
              totalEarnings: { increment: order.resellerProfit },
            },
          });
        }
      }

      sendTelegramNotification({
        title: `Paiement Passerelle Reçu — ${order.productTitle}`,
        ticketCode: order.ticketCode,
        type: 'ORDER',
        amount: `$${order.totalAmount.toFixed(2)} USD`,
        tenantId: order.tenantId || undefined,
        storeName: (order as any).tenant?.storeName || (order as any).tenant?.name,
        storeSubdomain: (order as any).tenant?.subdomain,
        platformProfit: order.platformProfit,
        resellerProfit: order.resellerProfit,
        details: `Paiement automatique via Passerelle Partenaire validé !\nStatut : Livré et exécuté.`,
      }).catch(console.error);
    }

    if (isBrowser) {
      if (order.tenantId) {
        const tenant = await prisma.tenant.findUnique({
          where: { id: order.tenantId },
          select: { subdomain: true },
        });
        if (tenant?.subdomain) {
          return NextResponse.redirect(`${baseUrl}/store/${tenant.subdomain}?lookup=true&code=${encodeURIComponent(order.ticketCode)}&paid=true`);
        }
      }
      return NextResponse.redirect(`${baseUrl}/?ticket=${encodeURIComponent(order.ticketCode)}&paid=true`);
    }

    return NextResponse.json({
      success: true,
      message: `Paiement validé et commande ${order.ticketCode} exécutée !`,
    });
  }

  // 2. CHECK OTP ORDER
  const otpOrder = await prisma.otpOrder.findFirst({
    where: {
      OR: [{ ticketCode: ticketCode.toUpperCase() }, { id: ticketCode }],
    },
    include: {
      tenant: true,
    },
  });

  if (otpOrder) {
    if (otpOrder.status === 'PENDING_PAYMENT' && isSuccessful) {
      const locked = await prisma.otpOrder.updateMany({
        where: { id: otpOrder.id, status: 'PENDING_PAYMENT' },
        data: { status: 'WAITING_SMS' },
      });

      if (locked.count > 0) {
        const provision = await provisionOtpOrderOnPayment(otpOrder);
        const assignedPhone = provision.phone || otpOrder.phone || '';

        sendTelegramNotification({
          title: `Paiement Passerelle Reçu — OTP ${otpOrder.service.toUpperCase()}`,
          ticketCode: otpOrder.ticketCode,
          type: 'OTP',
          amount: `$${otpOrder.sellingPrice.toFixed(2)} USD`,
          tenantId: otpOrder.tenantId || undefined,
          storeName: (otpOrder as any).tenant?.storeName || (otpOrder as any).tenant?.name,
          storeSubdomain: (otpOrder as any).tenant?.subdomain,
          platformProfit: otpOrder.platformProfit,
          resellerProfit: otpOrder.resellerProfit,
          details: provision.provisioned
            ? `Paiement automatique via Passerelle Partenaire validé ! Numéro attribué : ${assignedPhone || 'tzid ' + provision.tzid}. En attente de SMS.`
            : `Paiement validé, mais attribution OnlineSIM échouée : ${provision.errorMessage}`,
        }).catch(console.error);
      }
    }

    if (isBrowser) {
      return NextResponse.redirect(`${baseUrl}/otp?ticket=${encodeURIComponent(otpOrder.ticketCode)}&paid=true`);
    }

    return NextResponse.json({
      success: true,
      message: `Paiement validé pour le ticket OTP ${otpOrder.ticketCode}!`,
    });
  }

  if (isBrowser) {
    return NextResponse.redirect(`${baseUrl}/?ticket=${encodeURIComponent(ticketCode)}&paid=true`);
  }

  return NextResponse.json({ success: false, message: 'Ticket non trouvé dans la base' }, { status: 404 });
}

export async function POST(req: NextRequest) {
  try {
    return await processCallback(req);
  } catch (error: any) {
    console.error('Custom Gateway Callback POST Error:', error);
    const host = req.headers.get('host') || 'abonnementspro.com';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    if (isBrowserRequest(req)) {
      return NextResponse.redirect(`${protocol}://${host}/?error=callback_failed`);
    }
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    return await processCallback(req);
  } catch (error: any) {
    console.error('Custom Gateway Callback GET Error:', error);
    const host = req.headers.get('host') || 'abonnementspro.com';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    return NextResponse.redirect(`${protocol}://${host}/?error=callback_failed`);
  }
}
