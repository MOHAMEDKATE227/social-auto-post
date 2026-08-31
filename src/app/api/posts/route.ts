import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializePost } from "@/lib/types";
import { dispatchPost } from "@/lib/social";

const createSchema = z.object({
  title: z.string().min(1).max(120),
  type: z.enum(["text", "image", "video", "image_text", "video_text"]),
  caption: z.string().max(5000).optional().default(""),
  mediaUrls: z.array(z.string()).default([]),
  targetAccounts: z.array(z.string()).default([]),
  recurrence: z.enum(["none", "daily", "weekly"]).default("none"),
  recurrenceDays: z.array(z.number()).default([]),
  recurrenceTime: z.string().optional().nullable(),
  scheduledAt: z.string().nullable().optional(),
  status: z.enum(["draft", "scheduled"]).default("draft"),
});

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");

  const where: any = { userId: user.id };
  if (status) where.status = status;
  if (type) where.type = type;

  const posts = await db.post.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return NextResponse.json({ posts: posts.map(serializePost) });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }
    const d = parsed.data;

    // Validation: un post avec média doit avoir au moins une URL
    const needsMedia = ["image", "video", "image_text", "video_text"].includes(d.type);
    if (needsMedia && d.mediaUrls.length === 0) {
      return NextResponse.json({ error: "Au moins un média est requis pour ce type" }, { status: 400 });
    }
    const needsText = ["text", "image_text", "video_text"].includes(d.type);
    if (needsText && !d.caption?.trim()) {
      return NextResponse.json({ error: "Le texte est requis pour ce type" }, { status: 400 });
    }

    // Détermine le statut final et la date
    let status = d.status;
    let scheduledAt: Date | null = d.scheduledAt ? new Date(d.scheduledAt) : null;
    if (d.recurrence !== "none") {
      status = "scheduled"; // les récurrents sont toujours "scheduled"
      if (!d.recurrenceTime) {
        return NextResponse.json({ error: "L'heure de récurrence est requise" }, { status: 400 });
      }
      if (d.recurrence === "weekly" && d.recurrenceDays.length === 0) {
        return NextResponse.json({ error: "Sélectionnez au moins un jour" }, { status: 400 });
      }
      if (!scheduledAt) {
        // pour les récurrents sans date de départ, on prend aujourd'hui
        scheduledAt = new Date();
      }
    } else if (status === "scheduled" && !scheduledAt) {
      return NextResponse.json({ error: "Date de programmation requise" }, { status: 400 });
    }

    const post = await db.post.create({
      data: {
        userId: user.id,
        title: d.title,
        type: d.type,
        caption: d.caption || null,
        mediaUrls: JSON.stringify(d.mediaUrls),
        targetAccounts: JSON.stringify(d.targetAccounts),
        scheduledAt,
        recurrence: d.recurrence,
        recurrenceDays: d.recurrenceDays.length ? d.recurrenceDays.join(",") : null,
        recurrenceTime: d.recurrenceTime || null,
        status,
      },
    });
    return NextResponse.json({ post: serializePost(post) });
  } catch (e: any) {
    console.error("[posts POST] error", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// Helper partagé: exécute réellement la publication d'un post sur ses comptes cibles
export async function executePost(postId: string) {
  const post = await db.post.findUnique({
    where: { id: postId },
    include: { user: true },
  });
  if (!post) return { ok: false, error: "Post introuvable" };

  const mediaUrls: string[] = post.mediaUrls ? JSON.parse(post.mediaUrls) : [];
  const targetAccountIds: string[] = post.targetAccounts
    ? JSON.parse(post.targetAccounts)
    : [];

  // Si aucune cible, on prend tous les comptes connectés de l'utilisateur
  const accounts =
    targetAccountIds.length > 0
      ? await db.socialAccount.findMany({
          where: { id: { in: targetAccountIds }, userId: post.userId },
        })
      : await db.socialAccount.findMany({
          where: { userId: post.userId, isConnected: true },
        });

  if (accounts.length === 0) {
    await db.post.update({
      where: { id: postId },
      data: { status: "failed", errorMessage: "Aucun compte connecté" },
    });
    await db.postLog.create({
      data: {
        postId,
        userId: post.userId,
        provider: "-",
        status: "failed",
        message: "Aucun compte connecté",
      },
    });
    await db.notification.create({
      data: {
        userId: post.userId,
        postId,
        type: "error",
        title: "Publication échouée",
        message: `« ${post.title} » : aucun compte connecté.`,
      },
    });
    return { ok: false, error: "Aucun compte connecté" };
  }

  await db.post.update({ where: { id: postId }, data: { status: "publishing" } });

  const results: { provider: string; ok: boolean; msg?: string }[] = [];
  for (const acc of accounts) {
    const meta = acc.metadata ? JSON.parse(acc.metadata) : null;
    const res = await dispatchPost({
      provider: acc.provider,
      providerAccountId: acc.providerAccountId,
      accessToken: acc.accessToken,
      metadata: meta,
      type: post.type,
      caption: post.caption || "",
      mediaUrls,
    });
    results.push({
      provider: acc.provider,
      ok: res.ok,
      msg: res.ok ? res.providerMessageId : res.error,
    });
    await db.postLog.create({
      data: {
        postId,
        userId: post.userId,
        provider: acc.provider,
        status: res.ok ? "published" : "failed",
        message: res.ok ? `Publié (id: ${res.providerMessageId})` : res.error || "Erreur",
      },
    });
  }

  const anySuccess = results.some((r) => r.ok);
  const allSuccess = results.every((r) => r.ok);

  await db.post.update({
    where: { id: postId },
    data: {
      status: allSuccess ? "published" : anySuccess ? "published" : "failed",
      publishedAt: new Date(),
      errorMessage: allSuccess ? null : results.filter((r) => !r.ok).map((r) => `${r.provider}: ${r.msg}`).join(" | "),
    },
  });

  await db.notification.create({
    data: {
      userId: post.userId,
      postId,
      type: allSuccess ? "success" : anySuccess ? "success" : "error",
      title: allSuccess ? "Publication réussie" : anySuccess ? "Publication partielle" : "Publication échouée",
      message: `« ${post.title} » — ${results
        .map((r) => `${r.provider}: ${r.ok ? "OK" : "échec"}`)
        .join(", ")}`,
    },
  });

  return { ok: allSuccess };
}
