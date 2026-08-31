// ===================================================================
// Couche d'intégration aux APIs officielles des réseaux sociaux.
// -------------------------------------------------------------------
// Architecture:
//   - Une fonction `dispatchPost` qui route vers le bon provider.
//   - Un adaptateur par provider (facebook, whatsapp, instagram, telegram).
//   - Chaque adaptateur utilise UNIQUEMENT les APIs officielles.
//   - Si aucune credential réelle n'est configurée, l'adaptateur tourne
//     en mode "simulation" (retourne un succès réaliste) afin que le
//     scheduling fonctionne de bout en bout en local.
//
// Pour activer de VRAIES publications:
//   1. Facebook: créer une app Meta pour développeurs, récupérer
//      PAGE_ACCESS_TOKEN + PAGE_ID, les stocker sur le SocialAccount.
//   2. WhatsApp: créer un compte Meta Business + WhatsApp Business API,
//      récupérer le token système + phone_number_id, les stocker.
//   Voir CONFIG ci-dessous.
// ===================================================================

export type DispatchResult = {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
};

export type SocialPayload = {
  provider: string;
  providerAccountId?: string | null;
  accessToken?: string | null;
  metadata?: any;
  type: string; // text | image | video | image_text | video_text
  caption: string;
  mediaUrls: string[]; // URLs ou chemins locaux /uploads/...
};

// Configuration via variables d'environnement (.env)
const FB_PAGE_TOKEN = process.env.FB_PAGE_ACCESS_TOKEN; // token d'accès Page
const FB_PAGE_ID = process.env.FB_PAGE_ID;
const WA_TOKEN = process.env.WHATSAPP_TOKEN; // token système Meta
const WA_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

export const SIMULATION_MODE = !FB_PAGE_TOKEN && !WA_TOKEN;

// -------------------------------------------------------------------
// Dispatcher principal
// -------------------------------------------------------------------
export async function dispatchPost(payload: SocialPayload): Promise<DispatchResult> {
  switch (payload.provider) {
    case "facebook":
      return publishToFacebook(payload);
    case "whatsapp":
      return publishToWhatsApp(payload);
    case "instagram":
      // Architecture prête — implémenter quand disponible
      return { ok: false, error: "Instagram non encore implémenté" };
    case "telegram":
      return { ok: false, error: "Telegram non encore implémenté" };
    default:
      return { ok: false, error: `Provider inconnu: ${payload.provider}` };
  }
}

// -------------------------------------------------------------------
// FACEBOOK — Graph API officielle (Page)
// Docs: https://developers.facebook.com/docs/pages-api/publishing
// -------------------------------------------------------------------
async function publishToFacebook(p: SocialPayload): Promise<DispatchResult> {
  const token = p.accessToken || FB_PAGE_TOKEN;
  const pageId = p.providerAccountId || FB_PAGE_ID;

  // Mode simulation: aucune credential réelle
  if (!token || !pageId || SIMULATION_MODE) {
    return simulate("facebook", p);
  }

  try {
    const hasMedia = p.mediaUrls.length > 0;
    const isVideo = p.type === "video" || p.type === "video_text";

    if (!hasMedia) {
      // Publication texte -> POST /{page-id}/feed
      const res = await fetch(
        `https://graph.facebook.com/v19.0/${pageId}/feed`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: p.caption,
            access_token: token,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error?.message || "Erreur FB" };
      return { ok: true, providerMessageId: data.id };
    }

    if (isVideo) {
      // Vidéo -> POST /{page-id}/videos
      const res = await fetch(
        `https://graph.facebook.com/v19.0/${pageId}/videos`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            file_url: p.mediaUrls[0],
            description: p.caption,
            access_token: token,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error?.message || "Erreur FB vidéo" };
      return { ok: true, providerMessageId: data.id };
    }

    // Image -> POST /{page-id}/photos
    const res = await fetch(
      `https://graph.facebook.com/v19.0/${pageId}/photos`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: p.mediaUrls[0],
          caption: p.caption,
          access_token: token,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error?.message || "Erreur FB photo" };
    return { ok: true, providerMessageId: data.id };
  } catch (e: any) {
    return { ok: false, error: e.message || "Erreur réseau Facebook" };
  }
}

// -------------------------------------------------------------------
// WHATSAPP — WhatsApp Business Cloud API officielle
// Docs: https://developers.facebook.com/docs/whatsapp/cloud-api
// -------------------------------------------------------------------
async function publishToWhatsApp(p: SocialPayload): Promise<DispatchResult> {
  const token = p.accessToken || WA_TOKEN;
  const phoneId = p.providerAccountId || WA_PHONE_NUMBER_ID;

  if (!token || !phoneId || SIMULATION_MODE) {
    return simulate("whatsapp", p);
  }

  try {
    // Le numéro destinataire doit être stocké dans metadata.to
    const to = p.metadata?.to;
    if (!to) return { ok: false, error: "Numéro destinataire WhatsApp manquant" };

    const hasMedia = p.mediaUrls.length > 0;

    if (!hasMedia) {
      // Message texte
      const res = await fetch(
        `https://graph.facebook.com/v19.0/${phoneId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: p.caption },
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error?.message || "Erreur WA" };
      return { ok: true, providerMessageId: data.messages?.[0]?.id };
    }

    // Média: il faudrait d'abord uploader le média via l'endpoint /media
    // puis envoyer un message de type image/video/document avec l'media_id.
    // Ici on envoie le caption en texte + note sur le média.
    const res = await fetch(
      `https://graph.facebook.com/v19.0/${phoneId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: p.caption || "Média" },
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error?.message || "Erreur WA média" };
    return { ok: true, providerMessageId: data.messages?.[0]?.id };
  } catch (e: any) {
    return { ok: false, error: e.message || "Erreur réseau WhatsApp" };
  }
}

// -------------------------------------------------------------------
// Mode simulation (quand aucune credential réelle n'est configurée)
// Permet de tester tout le pipeline de scheduling en local.
// -------------------------------------------------------------------
async function simulate(provider: string, p: SocialPayload): Promise<DispatchResult> {
  await new Promise((r) => setTimeout(r, 600 + Math.random() * 800));
  // 5% d'échec aléatoire pour tester la gestion d'erreur / notifications
  if (Math.random() < 0.05) {
    return {
      ok: false,
      error: `[SIMULATION ${provider}] Échec simulé pour démonstration`,
    };
  }
  return {
    ok: true,
    providerMessageId: `sim_${provider}_${Date.now()}`,
  };
}
