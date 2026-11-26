'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  Share2,
  Video,
  MessageSquare,
  Link2,
  RefreshCw,
  Search,
  Megaphone,
  Film,
  Clapperboard,
  Send,
} from 'lucide-react';

export interface MarketingProductItem {
  id: string;
  title: string;
  slug?: string | null;
  category?: string | null;
  sellingPrice?: number | null;
  price?: number | null;
  description?: string | null;
}

interface MarketingContentGeneratorProps {
  mode: 'reseller' | 'admin';
  storeName: string;
  baseUrl: string;
  products: MarketingProductItem[];
}

type SocialPlatform = 'whatsapp' | 'facebook' | 'tiktok' | 'telegram' | 'x';
type MarketingAngle = 'urgence' | 'confiance' | 'economie';
type VideoFormat = 'motion' | 'ai_video' | 'script_reels';
type VideoRatio = '9:16' | '16:9';

export default function MarketingContentGenerator({
  mode,
  storeName,
  baseUrl,
  products,
}: MarketingContentGeneratorProps) {
  const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
  const displayStoreName = storeName?.trim() || (mode === 'admin' ? 'Abonnements Pro' : 'Notre Boutique');

  // Target selection: full site vs specific product
  const [targetType, setTargetType] = useState<'site' | 'product'>('site');
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  // Social post generator state
  const [platform, setPlatform] = useState<SocialPlatform>('whatsapp');
  const [angle, setAngle] = useState<MarketingAngle>('confiance');
  const [variantIndex, setVariantIndex] = useState<number>(0);
  const [generatedPost, setGeneratedPost] = useState<string>('');
  const [copiedPost, setCopiedPost] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Video prompt generator state
  const [videoFormat, setVideoFormat] = useState<VideoFormat>('motion');
  const [videoRatio, setVideoRatio] = useState<VideoRatio>('9:16');
  const [generatedVideoPrompt, setGeneratedVideoPrompt] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.category && p.category.toLowerCase().includes(q))
    );
  }, [products, productSearch]);

  useEffect(() => {
    if (targetType === 'product' && !selectedProductId && filteredProducts.length > 0) {
      setSelectedProductId(filteredProducts[0].id);
    }
  }, [targetType, selectedProductId, filteredProducts]);

  const selectedProduct = useMemo(() => {
    if (targetType !== 'product') return null;
    return products.find((p) => p.id === selectedProductId) || filteredProducts[0] || null;
  }, [targetType, products, selectedProductId, filteredProducts]);

  const targetUrl = useMemo(() => {
    if (targetType === 'product' && selectedProduct) {
      const slugOrId = selectedProduct.slug || selectedProduct.id;
      return mode === 'admin'
        ? `${cleanBaseUrl}/product/${slugOrId}`
        : `${cleanBaseUrl}/p/${slugOrId}`;
    }
    return cleanBaseUrl;
  }, [targetType, selectedProduct, cleanBaseUrl, mode]);

  const formattedPrice = useMemo(() => {
    if (!selectedProduct) return '';
    const usd = Number(selectedProduct.sellingPrice ?? selectedProduct.price ?? 0);
    if (!usd || Number.isNaN(usd)) return '';
    const fcfa = Math.round(usd * 650).toLocaleString('fr-FR');
    return `${fcfa} FCFA ($${usd.toFixed(2)})`;
  }, [selectedProduct]);

  // Build social media post whenever inputs change
  useEffect(() => {
    const prodTitle = selectedProduct?.title || '';
    const prodCategory = selectedProduct?.category || 'Abonnements & Services Digitaux';
    const priceTag = formattedPrice ? ` à seulement ${formattedPrice}` : '';

    const hooks: Record<MarketingAngle, string[]> = {
      urgence: [
        selectedProduct
          ? `🔥 OFFRE FLASH : ${prodTitle}${priceTag} disponible immédiatement !`
          : `🔥 ALERTE BON PLAN : Tous vos abonnements & services digitaux à prix cassés sur ${displayStoreName} !`,
        selectedProduct
          ? `⚡ Stock limité ! Profite de ${prodTitle}${priceTag} avant épuisement.`
          : `⏳ Dernières heures pour profiter des tarifs préférentiels sur ${displayStoreName} !`,
      ],
      confiance: [
        selectedProduct
          ? `✅ Accès officiel & garanti : ${prodTitle}${priceTag} — Livraison automatique en moins de 2 min !`
          : `🚀 Bienvenue sur ${displayStoreName} : Abonnements Pro, Licences IA, Streaming & Numéros OTP livrés 24/7 en automatique !`,
        selectedProduct
          ? `💎 Tu cherches ${prodTitle} fiable et sans coupure ? Commande directement en ligne en 30 secondes.`
          : `🛡️ Fini les arnaques ! Sur ${displayStoreName}, payez par Paiement Mobile et recevez vos accès instantanément.`,
      ],
      economie: [
        selectedProduct
          ? `💸 Pourquoi payer plein tarif ? Obtenez ${prodTitle}${priceTag} avec garantie incluse !`
          : `💰 Divisez par 3 le prix de vos abonnements IA, Streaming et Logiciels Pro grâce à ${displayStoreName} !`,
        selectedProduct
          ? `🎯 Économisez dès aujourd'hui sur ${prodTitle} (${prodCategory}) — Activation rapide et support 7j/7.`
          : `⚡ Un seul site pour tous vos services digitaux + numéros virtuels OTP multi-pays à prix imbattables.`,
      ],
    };

    const hook = hooks[angle][variantIndex % hooks[angle].length];

    const benefits = selectedProduct
      ? [
          '⚡ Livraison rapide & sécurisée (24/7)',
          '📱 Règlement simple via Paiement Mobile (Wave, Orange, MTN, Moov) ou Carte',
          '🛡️ Garantie & remplacement inclus pendant toute la durée',
        ]
      : [
          '🎬 Streaming, Outils IA, Logiciels Pro & Offres VIP en stock',
          '📲 Numéros virtuels OTP multi-pays (SMS en direct)',
          '💳 Paiement Mobile instantané & livraison automatique < 2 min',
        ];

    let text = '';
    if (platform === 'whatsapp') {
      text = `${hook}\n\n${benefits.join('\n')}\n\n👉 Commandez directement ici :\n${targetUrl}\n\n💬 Besoin d'aide ? Répondez directement à ce message !`;
    } else if (platform === 'facebook') {
      text = `${hook}\n\n${benefits.join('\n')}\n\n👇 Cliquez sur le lien ci-dessous pour commander en moins d'une minute :\n🔗 ${targetUrl}\n\n#AbonnementsPro #BonPlan #Digital #PaiementMobile #ServicesEnLigne`;
    } else if (platform === 'tiktok') {
      text = `${hook}\n\n✅ Livraison en 2 min • 💳 Paiement Mobile\n🔗 Lien direct : ${targetUrl}\n\n#businessenligne #bonplan #digital #astuce #ia #streaming #abonnements`;
    } else if (platform === 'telegram') {
      text = `🚨 **${displayStoreName.toUpperCase()}**\n\n${hook}\n\n${benefits.join('\n')}\n\n🔗 **Commander maintenant :** ${targetUrl}`;
    } else {
      // X / Twitter concise format
      const shortHook = selectedProduct
        ? `⚡ ${prodTitle}${priceTag} — Livraison rapide & Paiement Mobile !`
        : `🚀 ${displayStoreName} : Abonnements Pro, IA, Streaming & Numéros OTP en livraison automatique 24/7 !`;
      text = `${shortHook}\n\n👉 ${targetUrl}\n\n#Digital #SaaS #BonPlan`;
    }

    setGeneratedPost(text);
  }, [platform, angle, variantIndex, targetUrl, selectedProduct, formattedPrice, displayStoreName]);

  // Build video ad prompt whenever inputs change
  useEffect(() => {
    const subject = selectedProduct
      ? `le produit "${selectedProduct.title}" (${selectedProduct.category || 'Service Digital'}${formattedPrice ? `, prix : ${formattedPrice}` : ''})`
      : mode === 'admin'
        ? `la plateforme SaaS "${displayStoreName}" (création de boutique revendeur en marque blanche + catalogue + numéros OTP + Paiement Mobile)`
        : `la boutique "${displayStoreName}" (abonnements digitaux, licences pro, outils IA et numéros virtuels OTP)`;

    const ratioLabel = videoRatio === '9:16' ? '9:16 vertical (TikTok, Instagram Reels, YouTube Shorts)' : '16:9 paysage (YouTube, Facebook Ads, Site web)';

    let prompt = '';
    if (videoFormat === 'motion') {
      prompt = `Agis en tant que Directeur Artistique Motion Design & Développeur Remotion/React.
Génère le code complet et le storyboard animé d'une publicité Motion Design ultra-percutante de 35 à 45 secondes au format ${ratioLabel} pour promouvoir ${subject}.

DIRECTION ARTISTIQUE :
- Style : Fintech / SaaS Dark Mode premium (fond #090d16, cartes glassmorphism, accents Bleu Cyber #0ea5e9 et Vert Émeraude #10b981).
- Typographie : Grasse, cinétique, animations spring fluides.
- Éléments visuels : Mockups d'interface réalistes, badges « Livraison < 2 min » et « En Stock », bouton « Paiement Mobile » cliqué avec coche verte de validation, compteur animé.

DÉROULÉ DES SCÈNES :
1. [0s - 4s] HOOK CHOC : Question d'accroche percutante en gros texte animé sur le problème du client (payer trop cher / peur des arnaques / attente manuelle).
2. [4s - 15s] PRÉSENTATION : Révélation de ${selectedProduct ? selectedProduct.title : displayStoreName} avec zoom cinématique sur la carte produit / boutique, affichage clair des avantages (accès officiel, garantie, disponibilité 24/7).
3. [15s - 25s] PREUVE & PAIEMENT MOBILE : Animation fluide d'une commande validée en 3 clics par Paiement Mobile (Wave, Orange Money, MTN, Moov) et livraison instantanée du ticket/accès.
4. [25s - 35s] CALL-TO-ACTION FINAL : Logo + lien cliquable bien mis en avant :
   "${targetUrl}"
   Texte final : « Commande maintenant en 30 secondes » avec flèche animée et effet glow.

Inclus les indications de Sound Design (whoosh, click, notification chime) et la voix-off complète en français énergique et persuasif.`;
    } else if (videoFormat === 'ai_video') {
      prompt = `Prompt Vidéo IA (Runway Gen-3 / Kling / Google Veo / Sora) — Format ${ratioLabel} :

A sleek, high-energy commercial motion-graphics advertisement in dark fintech aesthetic (#090d16 background with glowing cyan #0ea5e9 and emerald #10b981 neon light streaks).
Scene 1: Fast kinetic 3D smartphone mockup floating in dark studio lighting, displaying a sleek modern digital storefront "${displayStoreName}"${selectedProduct ? ` highlighting "${selectedProduct.title}"` : ''}.
Scene 2: Smooth dynamic camera push-in as glowing holographic UI cards slide into frame showing instant digital delivery badges, verified checkmarks, and mobile payment icons (tap-to-pay animation with emerald shockwave).
Scene 3: Dramatic crisp light sweep revealing a clean bold end-card with glowing emerald button and URL text "${targetUrl}".
Ultra-sharp 4K commercial render, 60fps, smooth easing, volumetric lighting, Apple-keynote style tech ad, no blurry text.

---
Texte à superposer au montage (CapCut) :
- 0s-3s : "${selectedProduct ? `Arrête de payer plein tarif pour ${selectedProduct.title} !` : `Tous tes abonnements & OTP au meilleur prix ⚡`}"
- 3s-8s : "Livraison automatique en moins de 2 min • Paiement Mobile"
- Fin : "Commande ici 👉 ${targetUrl}"`;
    } else {
      prompt = `🎬 SCRIPT VIDÉO PUBLICITAIRE (${ratioLabel}) — ${selectedProduct ? selectedProduct.title : displayStoreName}

⏱️ 00s - 03s | HOOK (ACCROCHE VISUELLE & ORALE)
- Texte à l'écran : « ${selectedProduct ? `${selectedProduct.title} à prix imbattable ?` : `Le site secret pour tes abonnements & numéros OTP !`} »
- Voix / FaceCam : « ${selectedProduct ? `Si tu utilises ou veux prendre ${selectedProduct.title}, ne paye plus jamais le prix fort !` : `Arrête de chercher des vendeurs douteux sur WhatsApp pour tes abonnements ou numéros OTP !`} »
- Montage CapCut : Zoom rapide + effet sonore "Whoosh" + titre jaune/blanc contour noir.

⏱️ 03s - 18s | DÉMO & BÉNÉFICES
- Visuel : Capture d'écran en scroll rapide sur ${targetUrl} montrant la fiche, la description complète et le prix${formattedPrice ? ` (${formattedPrice})` : ''}.
- Voix : « Sur ${displayStoreName}, tout est clair, garanti et automatisé. Tu lis la description, tu cliques sur Commander, tu règles par Paiement Mobile en 30 secondes et tu reçois ton accès en moins de 2 minutes. »

⏱️ 18s - 30s | PREUVE DE LIVRAISON
- Visuel : Gros plan sur le ticket validé + notification de réception.
- Texte à l'écran : « ✅ Paiement Mobile validé • ⚡ Livraison 24/7 • 🛡️ Garanti »

⏱️ 30s - 40s | CALL TO ACTION (CONVERSION)
- Visuel : Flèche animée pointant vers la description / bio + affichage clair du lien :
  ${targetUrl}
- Voix : « Clique sur le lien en description ou en bio maintenant pour passer ta commande avant que le stock parte ! »`;
    }

    setGeneratedVideoPrompt(prompt);
  }, [videoFormat, videoRatio, selectedProduct, formattedPrice, displayStoreName, targetUrl, mode]);

  const handleCopy = (text: string, which: 'link' | 'post' | 'prompt') => {
    navigator.clipboard.writeText(text);
    if (which === 'link') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else if (which === 'post') {
      setCopiedPost(true);
      setTimeout(() => setCopiedPost(false), 2000);
    } else {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-sky-950/60 border border-sky-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/30 mb-2">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Studio Contenu &amp; Publicité</span>
          </div>
          <h3 className="text-lg font-black text-white">
            Générateur de Posts Réseaux Sociaux &amp; Prompts Vidéos Pub
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Sélectionnez votre site ou un produit précis pour générer instantanément des publications prêtes à poster avec votre lien, ainsi que des prompts pour créer vos vidéos publicitaires (Motion Design, IA vidéo, TikTok / Reels).
          </p>
        </div>
      </div>

      {/* STEP 1: TARGET SELECTOR (SITE OR PRODUCT) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-sky-400" />
            <span>1. Choisissez ce que vous voulez promouvoir</span>
          </h4>

          <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTargetType('site')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                targetType === 'site'
                  ? 'bg-sky-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Boutique / Site complet
            </button>
            <button
              type="button"
              onClick={() => setTargetType('product')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                targetType === 'product'
                  ? 'bg-sky-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Produit spécifique ({products.length})
            </button>
          </div>
        </div>

        {targetType === 'product' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Rechercher un produit..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <select
              value={selectedProduct?.id || ''}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              {filteredProducts.length === 0 ? (
                <option value="">Aucun produit trouvé</option>
              ) : (
                filteredProducts.map((p) => {
                  const usd = Number(p.sellingPrice ?? p.price ?? 0);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.title} {usd > 0 ? `($${usd.toFixed(2)})` : ''}
                    </option>
                  );
                })
              )}
            </select>
          </div>
        )}

        {/* Target URL Preview */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Lien inclus automatiquement dans vos contenus :
            </span>
            <span className="text-xs font-mono font-bold text-sky-400 truncate block mt-0.5">
              {targetUrl}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(targetUrl, 'link')}
            className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Lien copié !' : 'Copier le lien'}</span>
          </button>
        </div>
      </div>

      {/* STEP 2 & 3: TWO COLUMNS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* LEFT: SOCIAL MEDIA POST GENERATOR */}
        <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-black text-white flex items-center gap-2">
                <Share2 className="w-4 h-4 text-emerald-400" />
                <span>2. Contenu prêt à publier (Réseaux Sociaux)</span>
              </h4>
              <button
                type="button"
                onClick={() => setVariantIndex((v) => v + 1)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 border border-slate-700 transition-all"
                title="Générer une autre variante"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Autre variante</span>
              </button>
            </div>

            {/* Platform Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'whatsapp', label: 'WhatsApp' },
                  { id: 'facebook', label: 'Facebook / IG' },
                  { id: 'tiktok', label: 'TikTok / Reels' },
                  { id: 'telegram', label: 'Telegram' },
                  { id: 'x', label: 'X (Twitter)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPlatform(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                    platform === item.id
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Marketing Angle Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase text-slate-500">Angle :</span>
              {(
                [
                  { id: 'confiance', label: '🛡️ Confiance & Auto' },
                  { id: 'urgence', label: '🔥 Urgence & Flash' },
                  { id: 'economie', label: '💰 Prix & Économies' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAngle(a.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border ${
                    angle === a.id
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>

            {/* Editable Textarea */}
            <textarea
              rows={10}
              value={generatedPost}
              onChange={(e) => setGeneratedPost(e.target.value)}
              className="w-full p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-emerald-500 font-sans"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[10px] text-slate-500 font-mono">
              {generatedPost.length} caractères
            </span>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(generatedPost)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Publier sur WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopy(generatedPost, 'post')}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all"
              >
                {copiedPost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPost ? 'Post copié !' : 'Copier le post'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: VIDEO AD PROMPT GENERATOR */}
        <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-sm font-black text-white flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-purple-400" />
                <span>3. Prompts Vidéos Publicitaires (Réseaux Sociaux)</span>
              </h4>

              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setVideoRatio('9:16')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all ${
                    videoRatio === '9:16' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  9:16 Reels/TikTok
                </button>
                <button
                  type="button"
                  onClick={() => setVideoRatio('16:9')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all ${
                    videoRatio === '16:9' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  16:9 YouTube/FB
                </button>
              </div>
            </div>

            {/* Video Tool / Format Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setVideoFormat('motion')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  videoFormat === 'motion'
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Motion Design (Claude / Remotion)</span>
              </button>
              <button
                type="button"
                onClick={() => setVideoFormat('ai_video')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  videoFormat === 'ai_video'
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>IA Vidéo (Kling / Runway / Veo)</span>
              </button>
              <button
                type="button"
                onClick={() => setVideoFormat('script_reels')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  videoFormat === 'script_reels'
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Script TikTok / CapCut</span>
              </button>
            </div>

            {/* Editable Prompt Textarea */}
            <textarea
              rows={11}
              value={generatedVideoPrompt}
              onChange={(e) => setGeneratedVideoPrompt(e.target.value)}
              className="w-full p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-purple-500 font-mono"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[10px] text-slate-400">
              Prêt à coller dans Claude, Kling, Runway, Veo ou CapCut
            </span>
            <button
              type="button"
              onClick={() => handleCopy(generatedVideoPrompt, 'prompt')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-purple-500/20 transition-all shrink-0"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPrompt ? 'Prompt copié !' : 'Copier le Prompt Vidéo'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
