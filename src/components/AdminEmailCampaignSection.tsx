'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Mail,
  Send,
  Sparkles,
  Users,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  Wand2,
  Rocket,
} from 'lucide-react';

type AudienceType = 'all_contacts' | 'customers' | 'resellers' | 'active_resellers' | 'custom';
type CampaignPreset =
  | 'promo_catalog'
  | 'reseller_recruit'
  | 'otp_service'
  | 'vip_exclusives'
  | 'reseller_updates'
  | 'reseller_boost'
  | 'reseller_reactivate'
  | 'reseller_upgrade_pro';

type ConceptTarget = 'customers' | 'resellers';
type ConceptTone = 'pro' | 'urgence' | 'partenaire';

function generateEmailFromConcept({
  concept,
  target,
  tone,
  variant = 0,
}: {
  concept: string;
  target: ConceptTarget;
  tone: ConceptTone;
  variant?: number;
}): { subject: string; body: string; ctaText: string; ctaUrl: string } {
  const clean = concept.trim();
  const lower = clean.toLowerCase();

  const isPromo = /promo|réduc|reduc|remise|soldes|%|gratuit|offert|flash|baiss/i.test(lower);
  const isOtp = /otp|sms|numéro|numero|whatsapp|telegram/i.test(lower) && !/bot telegram|alerte telegram/i.test(lower);
  const isVip = /vip|exclusif|méthode|methode|privé|prive/i.test(lower);
  const isUpgrade = /pro|starter|plan|abonnement revendeur|domaine|marge/i.test(lower) && target === 'resellers';
  const isUpdate = /nouveauté|nouveaute|mise à jour|update|synchro|auto|resend|feexpay|retrait|fonctionnalit/i.test(lower);

  const isReseller =
    target === 'resellers' ||
    /revendeur|boutique|marge|retrait|wallet|dashboard|cockpit|vitrine/i.test(lower);

  const toneBadge =
    tone === 'urgence' ? '🔥 ' : tone === 'partenaire' ? '🤝 ' : '✨ ';

  if (isReseller) {
    const subjects = [
      `${toneBadge}{{name}}, nouveauté importante pour votre boutique revendeur !`,
      `${toneBadge}Info Partenaire {{name}} : ${clean.slice(0, 58)}${clean.length > 58 ? '...' : ''}`,
      `🚀 {{name}}, optimisez votre boutique Abonnements Pro dès aujourd'hui`,
    ];
    const intro =
      tone === 'urgence'
        ? `Nous avons une annonce importante à ne pas manquer pour développer rapidement les ventes de votre boutique :`
        : tone === 'partenaire'
          ? `En tant que partenaire revendeur sur Abonnements Pro, nous tenions à partager avec vous cette opportunité clé :`
          : `Nous avons mis en place une nouveauté importante pour vous aider à vendre davantage et plus facilement :`;

    const bullets = [
      isUpdate
        ? '⚙️ Automatisation renforcée pour une boutique encore plus fiable 24h/24'
        : '📦 Catalogue mis à jour automatiquement toutes les heures (zéro rupture cachée)',
      '💳 Encaissement direct via Paiement Mobile & suivi en temps réel dans votre cockpit',
      '📣 Générateur de posts réseaux sociaux & prompts vidéos prêt à l’emploi dans votre onglet Marketing',
    ];

    const ctaText = isUpgrade
      ? '👑 Découvrir les offres Pro'
      : '🚀 Accéder à mon Espace Revendeur';
    const ctaUrl = 'https://abonnementspro.com/reseller/dashboard';

    return {
      subject: subjects[variant % subjects.length],
      body: `Bonjour {{name}},

${intro}

📌 **${clean}**

Ce que cela change concrètement pour votre boutique :
${bullets.join('\n')}

Connectez-vous à votre tableau de bord revendeur pour en profiter dès maintenant et booster vos revenus.`,
      ctaText,
      ctaUrl,
    };
  }

  // Client / Prospect target
  const subjects = [
    isPromo
      ? `🔥 {{name}}, offre spéciale : ${clean.slice(0, 55)}${clean.length > 55 ? '...' : ''}`
      : `${toneBadge}{{name}}, ne manquez pas : ${clean.slice(0, 55)}${clean.length > 55 ? '...' : ''}`,
    `⚡ {{name}}, découvrez notre nouvelle annonce sur Abonnements Pro`,
  ];

  const intro =
    tone === 'urgence'
      ? `Profitez-en avant la fin de l'offre — voici ce que nous avons préparé pour vous :`
      : `Nous avons une excellente nouvelle pour vous sur Abonnements Pro :`;

  const ctaUrl = isOtp
    ? 'https://abonnementspro.com/otp'
    : isVip
      ? 'https://abonnementspro.com/exclusifs'
      : 'https://abonnementspro.com';

  const ctaText = isOtp
    ? '📲 Obtenir un numéro OTP'
    : isVip
      ? '👑 Voir les Offres VIP'
      : '🚀 Profiter de l’offre maintenant';

  return {
    subject: subjects[variant % subjects.length],
    body: `Bonjour {{name}},

${intro}

👉 **${clean}**

Pourquoi commander sur Abonnements Pro :
⚡ Livraison automatique en moins de 2 minutes, 24h/24 et 7j/7
📱 Règlement simple et rapide par Paiement Mobile ou Carte
🛡️ Accès vérifiés avec garantie et support réactif inclus

Cliquez ci-dessous pour découvrir les offres disponibles dès maintenant.`,
    ctaText,
    ctaUrl,
  };
}

const PRESET_TEMPLATES: Record<
  CampaignPreset,
  Array<{ subject: string; body: string; ctaText: string; ctaUrl: string }>
> = {
  reseller_updates: [
    {
      subject: '🆕 {{name}}, nouvelles améliorations disponibles sur votre boutique !',
      body: `Bonjour {{name}},

Votre plateforme Abonnements Pro vient de recevoir de nouvelles améliorations pour rendre votre boutique encore plus performante :

✅ Synchronisation automatique des stocks toutes les heures (zéro commande sur produit épuisé)
✅ Studio Contenu & Prompts Vidéos intégré dans votre onglet Marketing pour attirer plus de clients
✅ Livraison automatique & suivi optimisés via Paiement Mobile

Connectez-vous dès maintenant à votre tableau de bord pour découvrir toutes ces nouveautés.`,
      ctaText: '🚀 Ouvrir mon Cockpit Revendeur',
      ctaUrl: 'https://abonnementspro.com/reseller/dashboard',
    },
  ],
  reseller_boost: [
    {
      subject: '📈 {{name}}, 3 actions simples pour doubler les ventes de votre boutique',
      body: `Bonjour {{name}},

Vous souhaitez générer plus de commandes chaque semaine sur votre boutique revendeur ?

Voici les 3 leviers qui fonctionnent le mieux chez nos meilleurs partenaires :
1️⃣ Utilisez l'onglet **Marketing → Contenus & Vidéos Pub** pour publier chaque jour un statut WhatsApp ou un Reel TikTok avec le lien direct d'un produit phare.
2️⃣ Activez vos **Notifications Telegram** pour être alerté en direct à chaque vente.
3️⃣ Vérifiez vos **marges** et mettez en avant les produits à livraison automatique (< 2 min).

Passez à l'action dès aujourd'hui depuis votre espace revendeur !`,
      ctaText: '📊 Aller dans mon Espace Marketing',
      ctaUrl: 'https://abonnementspro.com/reseller/dashboard',
    },
  ],
  reseller_reactivate: [
    {
      subject: '⚡ {{name}}, votre boutique revendeur est prête — lancez vos premières ventes !',
      body: `Bonjour {{name}},

Votre compte revendeur est déjà créé sur Abonnements Pro, et tout le catalogue (abonnements, outils IA, numéros virtuels OTP) est prêt à être vendu sous votre marque.

Vous n'avez aucun stock à acheter d'avance :
🌐 Partagez simplement le lien de votre boutique sur WhatsApp, Facebook ou TikTok
💳 Vos clients règlent directement par Paiement Mobile
💰 Vos bénéfices sont crédités automatiquement sur votre portefeuille

Connectez-vous en 10 secondes pour personnaliser votre vitrine et encaisser vos premières commissions.`,
      ctaText: '🔑 Me connecter à ma boutique',
      ctaUrl: 'https://abonnementspro.com/reseller/login',
    },
  ],
  reseller_upgrade_pro: [
    {
      subject: '👑 {{name}}, réduisez vos coûts fournisseur et connectez votre propre domaine !',
      body: `Bonjour {{name}},

Saviez-vous qu'en passant à une offre supérieure (Starter ou Pro) sur Abonnements Pro, vous augmentez immédiatement votre bénéfice net sur chaque commande ?

Ce que vous débloquez :
📉 Réduction directe sur les tarifs fournisseurs (plus de marge dans votre poche)
🌐 Connexion de votre propre nom de domaine personnalisé (.com, .shop...)
🎨 Accès à tous les thèmes et templates de vitrine premium

Consultez les offres disponibles directement depuis votre tableau de bord.`,
      ctaText: '👑 Voir les offres Starter & Pro',
      ctaUrl: 'https://abonnementspro.com/reseller/dashboard',
    },
  ],
  promo_catalog: [
    {
      subject: '🔥 {{name}}, accédez à tous vos abonnements & outils IA à prix imbattables !',
      body: `Bonjour {{name}},

Bonne nouvelle ! De nouvelles offres et licences digitales sont désormais disponibles en livraison automatique 24h/24 et 7j/7 sur Abonnements Pro.

Ce que vous obtenez immédiatement :
✅ Abonnements Streaming, Outils IA & Logiciels Pro à tarifs réduits
⚡ Activation et livraison automatique en moins de 2 minutes
📱 Paiement simple et sécurisé par Paiement Mobile (Wave, Orange, MTN, Moov) ou Carte
🛡️ Garantie et support réactif inclus

Ne payez plus jamais le prix fort pour vos services digitaux.`,
      ctaText: '🚀 Découvrir le catalogue maintenant',
      ctaUrl: 'https://abonnementspro.com',
    },
    {
      subject: '⚡ Offre Flash : Vos abonnements livrés en 2 minutes sur Abonnements Pro',
      body: `Bonjour {{name}},

Vous cherchez des abonnements fiables, sans coupure et livrés instantanément ?

Sur Abonnements Pro, commandez en 30 secondes, réglez facilement via Paiement Mobile et recevez vos accès directement dans votre espace.

Des centaines de clients nous font déjà confiance chaque jour. Profitez des stocks disponibles dès maintenant !`,
      ctaText: '🛒 Voir les offres disponibles',
      ctaUrl: 'https://abonnementspro.com',
    },
  ],
  reseller_recruit: [
    {
      subject: '💼 {{name}}, lancez votre propre boutique digitale en 2 minutes (sans stock) !',
      body: `Bonjour {{name}},

Et si vous lanciez dès aujourd'hui votre propre business de vente d'abonnements digitaux et de numéros virtuels OTP ?

Avec Abonnements Pro SaaS :
🌐 Vous obtenez votre propre boutique en marque blanche (sous-domaine ou domaine personnalisé)
📦 Des centaines de produits déjà prêts et synchronisés (zéro stock à acheter d'avance)
💰 Vous fixez vos propres marges et encaissez directement par Paiement Mobile
🔔 Alertes automatiques sur Telegram & E-mail à chaque commande

Créez votre boutique en quelques clics et commencez à encaisser dès cette semaine.`,
      ctaText: '✨ Créer ma boutique Revendeur',
      ctaUrl: 'https://abonnementspro.com/reseller/register',
    },
  ],
  otp_service: [
    {
      subject: '📲 Besoin d’un numéro virtuel OTP ? Recevez vos SMS en direct 24/7 !',
      body: `Bonjour {{name}},

Activez vos comptes WhatsApp, Telegram, Google, réseaux sociaux ou outils IA en toute confidentialité grâce à notre service de numéros virtuels OTP multi-pays.

🇺🇸 États-Unis, 🇫🇷 France, 🇬🇧 Royaume-Uni et plus de 10 pays disponibles :
⚡ Attribution rapide du numéro
💬 Réception du code SMS en temps réel sur votre écran
💳 Règlement instantané par Paiement Mobile

Testez le service OTP dès maintenant !`,
      ctaText: '📲 Obtenir un numéro virtuel OTP',
      ctaUrl: 'https://abonnementspro.com/otp',
    },
  ],
  vip_exclusives: [
    {
      subject: '👑 {{name}}, découvrez nos Offres Exclusives VIP (accès privés & méthodes)',
      body: `Bonjour {{name}},

Une sélection privée d'offres exclusives VIP vient d'être mise à jour sur Abonnements Pro.

Des outils premium, accès privilégiés et formules avancées avec garantie incluse, disponibles en quantité limitée.

Consultez la vitrine VIP avant épuisement des accès !`,
      ctaText: '👑 Accéder aux Offres VIP',
      ctaUrl: 'https://abonnementspro.com/exclusifs',
    },
  ],
};

export default function AdminEmailCampaignSection() {
  const [loading, setLoading] = useState(true);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [smtpHost, setSmtpHost] = useState<string | null>(null);
  const [smtpFrom, setSmtpFrom] = useState<string | null>(null);
  const [counts, setCounts] = useState({
    customers: 0,
    resellers: 0,
    activeResellers: 0,
    allContacts: 0,
  });

  // Campaign form state
  const [audience, setAudience] = useState<AudienceType>('all_contacts');
  const [customEmails, setCustomEmails] = useState<string>('');
  const [preset, setPreset] = useState<CampaignPreset>('promo_catalog');
  const [variantIdx, setVariantIdx] = useState<number>(0);

  // Concept-based email generator state
  const [conceptInput, setConceptInput] = useState<string>('');
  const [conceptTarget, setConceptTarget] = useState<ConceptTarget>('resellers');
  const [conceptTone, setConceptTone] = useState<ConceptTone>('pro');
  const [conceptVariant, setConceptVariant] = useState<number>(0);

  const [subject, setSubject] = useState<string>(PRESET_TEMPLATES.promo_catalog[0].subject);
  const [bodyText, setBodyText] = useState<string>(PRESET_TEMPLATES.promo_catalog[0].body);
  const [ctaText, setCtaText] = useState<string>(PRESET_TEMPLATES.promo_catalog[0].ctaText);
  const [ctaUrl, setCtaUrl] = useState<string>(PRESET_TEMPLATES.promo_catalog[0].ctaUrl);

  const [testEmail, setTestEmail] = useState<string>('');
  const [sendingTest, setSendingTest] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ success: boolean; text: string; details?: string[] } | null>(null);

  const fetchCampaignInfo = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/email-campaign');
      const data = await res.json();
      if (data.success) {
        setSmtpConfigured(Boolean(data.smtpConfigured));
        setSmtpHost(data.provider || data.smtpHost || null);
        setSmtpFrom(data.smtpFrom || null);
        if (data.counts) setCounts(data.counts);
        if (!testEmail && data.smtpFrom) {
          const match = String(data.smtpFrom).match(/<([^>]+)>/);
          setTestEmail(match ? match[1] : String(data.smtpFrom));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaignInfo();
  }, []);

  const extraEmailsCount = useMemo(() => {
    if (!customEmails.trim()) return 0;
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const set = new Set(
      customEmails
        .split(/[\s,;]+/)
        .map((t) => t.trim().toLowerCase())
        .filter((t) => regex.test(t))
    );
    return set.size;
  }, [customEmails]);

  const estimatedTotal = useMemo(() => {
    if (audience === 'custom') return extraEmailsCount;
    const base =
      audience === 'customers'
        ? counts.customers
        : audience === 'resellers'
          ? counts.resellers
          : audience === 'active_resellers'
            ? counts.activeResellers
            : counts.allContacts;
    return base + extraEmailsCount;
  }, [audience, counts, extraEmailsCount]);

  const handleAutoCompose = (selectedPreset: CampaignPreset = preset, nextVariant?: number) => {
    const list = PRESET_TEMPLATES[selectedPreset];
    const idx = nextVariant !== undefined ? nextVariant % list.length : variantIdx % list.length;
    const tpl = list[idx];
    setPreset(selectedPreset);
    setSubject(tpl.subject);
    setBodyText(tpl.body);
    setCtaText(tpl.ctaText);
    setCtaUrl(tpl.ctaUrl);
  };

  const handleComposeFromConcept = () => {
    if (!conceptInput.trim()) return;
    const nextVar = conceptVariant + 1;
    setConceptVariant(nextVar);
    const effectiveTarget: ConceptTarget =
      audience === 'resellers' || audience === 'active_resellers'
        ? 'resellers'
        : audience === 'customers'
          ? 'customers'
          : conceptTarget;

    const generated = generateEmailFromConcept({
      concept: conceptInput,
      target: effectiveTarget,
      tone: conceptTone,
      variant: nextVar - 1,
    });
    setSubject(generated.subject);
    setBodyText(generated.body);
    setCtaText(generated.ctaText);
    setCtaUrl(generated.ctaUrl);
  };

  const handleSendCampaign = async (mode: 'test' | 'send') => {
    if (mode === 'test') setSendingTest(true);
    else setLaunching(true);
    setResultMsg(null);

    try {
      const res = await fetch('/api/admin/email-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          audience,
          customEmails,
          subject,
          bodyText,
          ctaText,
          ctaUrl,
          testEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Erreur lors de l\'envoi de la campagne');
      }
      setResultMsg({
        success: true,
        text: data.message,
        details: data.errors?.length ? data.errors : undefined,
      });
    } catch (err: any) {
      setResultMsg({
        success: false,
        text: err.message || 'Échec de l\'envoi',
      });
    } finally {
      setSendingTest(false);
      setLaunching(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-sky-400" />
        <span>Chargement des audiences et de la connexion Brevo...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header + Brevo Status */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-950/50 via-slate-900 to-indigo-950/50 border border-sky-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/30 mb-2">
            <Mail className="w-3.5 h-3.5" />
            <span>Campagnes E-mail Automatisées (Brevo)</span>
          </div>
          <h3 className="text-lg font-black text-white">
            Rédaction Automatique &amp; Envoi de Campagnes E-mail
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Sélectionnez vos clients ou prospects déjà présents sur la plateforme, générez automatiquement l&apos;e-mail promotionnel et lancez la campagne via votre relais Brevo.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {smtpConfigured ? (
            <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div>Relais actif ({smtpHost || 'Brevo'})</div>
                {smtpFrom && <div className="text-[10px] text-emerald-400/80 font-mono">{smtpFrom}</div>}
              </div>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>SMTP Brevo non configuré (allez dans l&apos;onglet SMTP)</span>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {resultMsg && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 text-xs font-semibold ${
            resultMsg.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {resultMsg.success ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div>{resultMsg.text}</div>
            {resultMsg.details && resultMsg.details.length > 0 && (
              <ul className="text-[11px] opacity-80 list-disc pl-4 font-mono">
                {resultMsg.details.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* STEP 1: AUDIENCE SELECTION */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-400" />
            <span>1. Audience &amp; Destinataires</span>
          </h4>
          <span className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-mono font-bold">
            Total estimé : {estimatedTotal} destinataire(s)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {(
            [
              { id: 'all_contacts', label: 'Tous les contacts', count: counts.allContacts },
              { id: 'customers', label: 'Clients (Commandes/OTP)', count: counts.customers },
              { id: 'resellers', label: 'Tous les revendeurs', count: counts.resellers },
              { id: 'active_resellers', label: 'Revendeurs actifs', count: counts.activeResellers },
              { id: 'custom', label: 'Liste perso uniquement', count: extraEmailsCount },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAudience(item.id)}
              className={`p-3 rounded-2xl border text-left transition-all ${
                audience === item.id
                  ? 'bg-sky-500/15 border-sky-500/50 text-white shadow-md'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold">{item.label}</div>
              <div className="text-lg font-black font-mono text-sky-400 mt-0.5">{item.count}</div>
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-300">
            Ajouter / Coller des e-mails de prospects supplémentaires (optionnel — séparés par virgule, espace ou retour à la ligne) :
          </label>
          <textarea
            rows={3}
            value={customEmails}
            onChange={(e) => setCustomEmails(e.target.value)}
            placeholder="Ex: client1@gmail.com, prospect2@yahoo.fr..."
            className="w-full p-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-sky-500"
          />
          {extraEmailsCount > 0 && (
            <p className="text-[11px] text-emerald-400 font-bold">
              ✓ {extraEmailsCount} adresse(s) e-mail valide(s) détectée(s) dans votre liste collée.
            </p>
          )}
        </div>
      </div>

      {/* STEP 2: AUTO COMPOSER + LIVE PREVIEW */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* LEFT: EDITOR & AUTO GENERATOR */}
        <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-purple-400" />
              <span>2. Rédaction Automatique de l&apos;E-mail</span>
            </h4>
            <button
              type="button"
              onClick={() => {
                const next = variantIdx + 1;
                setVariantIdx(next);
                handleAutoCompose(preset, next);
              }}
              className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Rédiger / Varier automatiquement</span>
            </button>
          </div>

          {/* Concept-to-Email Smart Generator */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/40 via-slate-950 to-sky-950/30 border border-purple-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Proposer un e-mail depuis votre concept</span>
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  value={conceptTarget}
                  onChange={(e) => setConceptTarget(e.target.value as ConceptTarget)}
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200 focus:outline-none"
                >
                  <option value="resellers">Cible : Revendeurs</option>
                  <option value="customers">Cible : Clients / Prospects</option>
                </select>
                <select
                  value={conceptTone}
                  onChange={(e) => setConceptTone(e.target.value as ConceptTone)}
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200 focus:outline-none"
                >
                  <option value="pro">Ton : Pro &amp; Clair</option>
                  <option value="partenaire">Ton : Partenaire</option>
                  <option value="urgence">Ton : Urgence / Promo</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={conceptInput}
                onChange={(e) => setConceptInput(e.target.value)}
                placeholder="Ex: Annoncer la synchro auto 1h et le nouveau studio vidéo pour booster les ventes..."
                className="flex-1 px-3.5 py-2 bg-slate-950 border border-purple-500/30 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
              />
              <button
                type="button"
                onClick={handleComposeFromConcept}
                disabled={!conceptInput.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-sky-500 hover:from-purple-400 hover:to-sky-400 text-white text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-40 transition-all shrink-0"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Proposer un e-mail</span>
              </button>
            </div>
          </div>

          {/* Preset pills: Clients vs Revendeurs */}
          <div className="space-y-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 block mb-1">
                Modèles dédiés aux Revendeurs :
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'reseller_updates', label: '🆕 Nouveautés Plateforme' },
                    { id: 'reseller_boost', label: '📈 Booster leurs Ventes' },
                    { id: 'reseller_reactivate', label: '⚡ Relance Inactifs' },
                    { id: 'reseller_upgrade_pro', label: '👑 Passer Offre Pro' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAutoCompose(p.id, 0)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      preset === p.id
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 block mb-1">
                Modèles Clients &amp; Prospects :
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'promo_catalog', label: '🔥 Promo Catalogue' },
                    { id: 'reseller_recruit', label: '💼 Recruter Revendeurs' },
                    { id: 'otp_service', label: '📲 Service OTP SMS' },
                    { id: 'vip_exclusives', label: '👑 Offres VIP' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAutoCompose(p.id, 0)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      preset === p.id
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Objet de l&apos;e-mail * <span className="text-slate-500">(Variable dispo : {'{{name}}'})</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Contenu du message *
              </label>
              <textarea
                rows={10}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Texte du bouton CTA
                </label>
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder="Ex: Découvrir les offres"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Lien du bouton CTA
                </label>
                <input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="https://abonnementspro.com"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-sky-400 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: LIVE PREVIEW & LAUNCH CONTROLS */}
        <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>3. Aperçu en direct &amp; Lancement</span>
            </h4>

            {/* Simulated Email Inbox Card */}
            <div className="p-5 rounded-2xl bg-[#0b0f19] border border-slate-800 space-y-4">
              <div className="border-b border-slate-800 pb-3 space-y-1">
                <div className="text-[10px] text-slate-500 uppercase font-bold">Objet :</div>
                <div className="text-xs font-bold text-white">
                  {subject.replace(/\{\{name\}\}/gi, 'Client')}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold uppercase">
                  Abonnements Pro
                </span>
                <div className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                  {bodyText
                    .replace(/\{\{name\}\}/gi, 'Client')
                    .replace(/\{\{store_url\}\}/gi, ctaUrl || 'https://abonnementspro.com')}
                </div>
                {ctaText.trim() && (
                  <div className="pt-2 text-center">
                    <span className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-black">
                      {ctaText}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Test & Launch Controls */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Votre e-mail pour test..."
                className="flex-1 px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => handleSendCampaign('test')}
                disabled={sendingTest || launching || !smtpConfigured}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700 disabled:opacity-50 transition-all shrink-0"
              >
                {sendingTest ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5 text-sky-400" />}
                <span>Envoyer un test</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSendCampaign('send')}
              disabled={launching || sendingTest || !smtpConfigured || estimatedTotal === 0}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-600 hover:from-emerald-400 hover:to-sky-500 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 disabled:opacity-50 transition-all"
            >
              {launching ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Envoi automatique en cours via Brevo...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4" />
                  <span>Lancer la Campagne Automatique ({estimatedTotal} destinataires)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
