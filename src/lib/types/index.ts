// Types et constantes partagés entre client et serveur

export type Provider = "facebook" | "whatsapp" | "instagram" | "telegram";

export type PostType =
  | "text"
  | "image"
  | "video"
  | "image_text"
  | "video_text";

export type Recurrence = "none" | "daily" | "weekly";

export type PostStatus =
  | "draft"
  | "scheduled"
  | "publishing"
  | "published"
  | "failed";

export type NotificationType = "success" | "error" | "info";

export const PROVIDERS: {
  id: Provider;
  label: string;
  color: string;
  available: boolean;
  description: string;
}[] = [
  {
    id: "facebook",
    label: "Facebook",
    color: "#1877F2",
    available: true,
    description: "Publier sur une Page Facebook via Graph API officielle.",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    color: "#25D366",
    available: true,
    description: "Envoyer des messages via WhatsApp Business API officielle.",
  },
  {
    id: "instagram",
    label: "Instagram",
    color: "#E4405F",
    available: false,
    description: "Bientôt disponible — architecture déjà prête.",
  },
  {
    id: "telegram",
    label: "Telegram",
    color: "#229ED9",
    available: false,
    description: "Bientôt disponible — architecture déjà prête.",
  },
];

export const POST_TYPES: {
  id: PostType;
  label: string;
  icon: string;
  needsMedia: boolean;
  needsText: boolean;
}[] = [
  { id: "text", label: "Texte", icon: "Type", needsMedia: false, needsText: true },
  { id: "image", label: "Image", icon: "Image", needsMedia: true, needsText: false },
  { id: "video", label: "Vidéo", icon: "Video", needsMedia: true, needsText: false },
  { id: "image_text", label: "Image + Texte", icon: "ImagePlus", needsMedia: true, needsText: true },
  { id: "video_text", label: "Vidéo + Texte", icon: "Clapperboard", needsMedia: true, needsText: true },
];

export const RECURRENCES: {
  id: Recurrence;
  label: string;
  description: string;
}[] = [
  { id: "none", label: "Une seule fois", description: "Publier à une date et heure précises" },
  { id: "daily", label: "Tous les jours", description: "Publier chaque jour à la même heure" },
  { id: "weekly", label: "Chaque semaine", description: "Publier certains jours de la semaine" },
];

export const WEEKDAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

export const STATUS_META: Record<
  PostStatus,
  { label: string; color: string; bg: string }
> = {
  draft: { label: "Brouillon", color: "#6b7280", bg: "#f3f4f6" },
  scheduled: { label: "Programmée", color: "#1d4ed8", bg: "#dbeafe" },
  publishing: { label: "Publication…", color: "#a16207", bg: "#fef3c7" },
  published: { label: "Publiée", color: "#15803d", bg: "#dcfce7" },
  failed: { label: "Échec", color: "#b91c1c", bg: "#fee2e2" },
};

// Transforme un Post Prisma en objet sérialisable (dates -> ISO, JSON -> objets)
export function serializePost(p: any) {
  return {
    id: p.id,
    userId: p.userId,
    title: p.title,
    type: p.type as PostType,
    caption: p.caption ?? "",
    mediaUrls: p.mediaUrls ? (JSON.parse(p.mediaUrls) as string[]) : [],
    targetAccounts: p.targetAccounts
      ? (JSON.parse(p.targetAccounts) as string[])
      : [],
    scheduledAt: p.scheduledAt ? p.scheduledAt.toISOString() : null,
    recurrence: p.recurrence as Recurrence,
    recurrenceDays: p.recurrenceDays
      ? p.recurrenceDays.split(",").map(Number)
      : [],
    recurrenceTime: p.recurrenceTime ?? null,
    status: p.status as PostStatus,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    errorMessage: p.errorMessage ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function serializeAccount(a: any) {
  return {
    id: a.id,
    userId: a.userId,
    provider: a.provider as Provider,
    displayName: a.displayName,
    providerAccountId: a.providerAccountId ?? null,
    isConnected: a.isConnected,
    scope: a.scope ?? null,
    tokenExpiresAt: a.tokenExpiresAt ? a.tokenExpiresAt.toISOString() : null,
    metadata: a.metadata ? JSON.parse(a.metadata) : null,
    createdAt: a.createdAt.toISOString(),
  };
}

export function serializeNotification(n: any) {
  return {
    id: n.id,
    userId: n.userId,
    postId: n.postId ?? null,
    type: n.type as NotificationType,
    title: n.title,
    message: n.message,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  };
}
