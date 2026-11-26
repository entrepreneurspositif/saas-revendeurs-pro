import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';
import { getSmtpConfig } from '@/lib/mail';

export const dynamic = 'force-dynamic';

interface Recipient {
  email: string;
  name: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseCustomEmails(raw: string): Recipient[] {
  if (!raw || typeof raw !== 'string') return [];
  const tokens = raw.split(/[\s,;]+/).map((t) => t.trim().toLowerCase()).filter(Boolean);
  const seen = new Set<string>();
  const list: Recipient[] = [];
  for (const email of tokens) {
    if (EMAIL_REGEX.test(email) && !seen.has(email)) {
      seen.add(email);
      list.push({ email, name: 'Client' });
    }
  }
  return list;
}

async function getAudienceRecipients(audience: string): Promise<Recipient[]> {
  const map = new Map<string, Recipient>();

  const addRecipient = (email?: string | null, name?: string | null) => {
    const clean = (email || '').trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) return;
    if (!map.has(clean)) {
      map.set(clean, { email: clean, name: (name || '').trim() || 'Client' });
    }
  };

  if (audience === 'customers' || audience === 'all_contacts') {
    const [users, otpOrders] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        select: { email: true, name: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.otpOrder.findMany({
        where: { customerEmail: { not: null } },
        select: { customerEmail: true, customerName: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    for (const u of users) addRecipient(u.email, u.name);
    for (const o of otpOrders) addRecipient(o.customerEmail, o.customerName);
  }

  if (audience === 'resellers' || audience === 'active_resellers' || audience === 'all_contacts') {
    const tenants = await prisma.tenant.findMany({
      where: audience === 'active_resellers' ? { isActive: true } : undefined,
      select: { email: true, name: true, storeName: true },
      orderBy: { createdAt: 'desc' },
    });

    for (const t of tenants) {
      addRecipient(t.email, t.name || t.storeName || 'Partenaire');
    }
  }

  return Array.from(map.values());
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCampaignHtml({
  subject,
  body,
  ctaText,
  ctaUrl,
}: {
  subject: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
}) {
  const formattedBody = escapeHtml(body).replace(/\n/g, '<br />');
  const safeCtaUrl = ctaUrl?.trim() || 'https://abonnementspro.com';
  const safeCtaText = ctaText?.trim();

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(subject)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0f19; color: #f8fafc; margin: 0; padding: 24px; }
    .container { max-width: 580px; margin: 0 auto; background-color: #111827; border: 1px solid #1f2937; border-radius: 16px; overflow: hidden; padding: 32px 28px; }
    .badge { display: inline-block; background-color: #0284c7; color: #ffffff; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 16px; letter-spacing: 0.5px; }
    h1 { color: #ffffff; font-size: 20px; margin: 0 0 16px 0; font-weight: 800; line-height: 1.3; }
    .content { color: #cbd5e1; font-size: 14px; line-height: 1.7; margin: 0 0 24px 0; }
    .btn-wrap { text-align: center; margin: 28px 0 20px 0; }
    .btn { display: inline-block; background: linear-gradient(135deg, #0ea5e9, #4f46e5); color: #ffffff !important; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 800; font-size: 14px; }
    .footer { margin-top: 28px; padding-top: 18px; border-top: 1px solid #1f2937; font-size: 11px; color: #64748b; text-align: center; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="badge">Abonnements Pro</div>
    <h1>${escapeHtml(subject)}</h1>
    <div class="content">${formattedBody}</div>
    ${
      safeCtaText
        ? `<div class="btn-wrap">
            <a href="${escapeHtml(safeCtaUrl)}" class="btn" target="_blank">${escapeHtml(safeCtaText)}</a>
          </div>`
        : ''
    }
    <div class="footer">
      Abonnements Pro &bull; <a href="https://abonnementspro.com" style="color:#38bdf8;text-decoration:none;">abonnementspro.com</a><br />
      Vous recevez cet e-mail suite à votre intérêt ou activité sur notre plateforme.
    </div>
  </div>
</body>
</html>
  `.trim();
}

export async function GET() {
  try {
    const [smtpConfig, customers, resellers, activeResellers, allContacts] = await Promise.all([
      getSmtpConfig(),
      getAudienceRecipients('customers'),
      getAudienceRecipients('resellers'),
      getAudienceRecipients('active_resellers'),
      getAudienceRecipients('all_contacts'),
    ]);

    return NextResponse.json({
      success: true,
      smtpConfigured: Boolean(smtpConfig),
      smtpHost: smtpConfig?.host || null,
      smtpFrom: smtpConfig?.from || null,
      counts: {
        customers: customers.length,
        resellers: resellers.length,
        activeResellers: activeResellers.length,
        allContacts: allContacts.length,
      },
    });
  } catch (error: any) {
    console.error('Email Campaign GET Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      mode = 'send',
      audience = 'all_contacts',
      customEmails = '',
      subject = '',
      bodyText = '',
      ctaText = '',
      ctaUrl = 'https://abonnementspro.com',
      testEmail = '',
    } = body;

    if (!subject.trim() || !bodyText.trim()) {
      return NextResponse.json(
        { success: false, message: 'L\'objet et le contenu de l\'e-mail sont obligatoires.' },
        { status: 400 }
      );
    }

    const config = await getSmtpConfig();
    if (!config) {
      return NextResponse.json(
        {
          success: false,
          message: 'SMTP / Brevo non configuré. Veuillez d\'abord configurer vos identifiants Brevo dans l\'onglet SMTP.',
        },
        { status: 400 }
      );
    }

    let targets: Recipient[] = [];

    if (mode === 'test') {
      const cleanTest = String(testEmail || config.from || config.user).trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanTest)) {
        return NextResponse.json(
          { success: false, message: 'Adresse e-mail de test invalide.' },
          { status: 400 }
        );
      }
      targets = [{ email: cleanTest, name: 'Admin Test' }];
    } else {
      const dbTargets = audience === 'custom' ? [] : await getAudienceRecipients(audience);
      const extraTargets = parseCustomEmails(customEmails);

      const merged = new Map<string, Recipient>();
      for (const r of dbTargets) merged.set(r.email, r);
      for (const r of extraTargets) {
        if (!merged.has(r.email)) merged.set(r.email, r);
      }
      targets = Array.from(merged.values());
    }

    if (targets.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Aucun destinataire valide trouvé pour cette campagne.' },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 3,
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    const fromHeader = config.from.includes('<')
      ? config.from
      : `"Abonnements Pro" <${config.from}>`;

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    // Send in controlled batches of 5 to respect Brevo SMTP limits smoothly
    const BATCH_SIZE = 5;
    for (let i = 0; i < targets.length; i += BATCH_SIZE) {
      const batch = targets.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (recipient) => {
          const personalizedBody = bodyText
            .replace(/\{\{name\}\}/gi, recipient.name)
            .replace(/\{\{store_url\}\}/gi, ctaUrl || 'https://abonnementspro.com');
          const personalizedSubject = subject
            .replace(/\{\{name\}\}/gi, recipient.name);

          const html = buildCampaignHtml({
            subject: personalizedSubject,
            body: personalizedBody,
            ctaText,
            ctaUrl,
          });

          const text = `${personalizedBody}\n\n${ctaText ? `${ctaText} : ${ctaUrl || 'https://abonnementspro.com'}` : ''}`.trim();

          try {
            await transporter.sendMail({
              from: fromHeader,
              to: recipient.email,
              subject: personalizedSubject,
              html,
              text,
            });
            sentCount++;
          } catch (err: any) {
            failedCount++;
            if (errors.length < 5) {
              errors.push(`${recipient.email}: ${err.message}`);
            }
          }
        })
      );
    }

    transporter.close();

    return NextResponse.json({
      success: sentCount > 0,
      mode,
      totalTargets: targets.length,
      sentCount,
      failedCount,
      errors,
      message:
        mode === 'test'
          ? `E-mail de test envoyé avec succès à ${targets[0].email} via Brevo !`
          : `Campagne terminée : ${sentCount} e-mail(s) envoyé(s) sur ${targets.length}${failedCount > 0 ? ` (${failedCount} échec(s))` : ''}.`,
    });
  } catch (error: any) {
    console.error('Email Campaign POST Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
