import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializePost } from "@/lib/types";
import { executePost } from "../route";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;
  const post = await db.post.findFirst({ where: { id, userId: user.id } });
  if (!post) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  return NextResponse.json({ post: serializePost(post) });
}

const updateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  type: z.enum(["text", "image", "video", "image_text", "video_text"]).optional(),
  caption: z.string().max(5000).optional(),
  mediaUrls: z.array(z.string()).optional(),
  targetAccounts: z.array(z.string()).optional(),
  recurrence: z.enum(["none", "daily", "weekly"]).optional(),
  recurrenceDays: z.array(z.number()).optional(),
  recurrenceTime: z.string().nullable().optional(),
  scheduledAt: z.string().nullable().optional(),
  status: z.enum(["draft", "scheduled"]).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;

  const existing = await db.post.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (existing.status === "published" || existing.status === "publishing") {
    return NextResponse.json(
      { error: "Une publication déjà publiée ne peut être modifiée" },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const data: any = {};
    if (d.title !== undefined) data.title = d.title;
    if (d.type !== undefined) data.type = d.type;
    if (d.caption !== undefined) data.caption = d.caption || null;
    if (d.mediaUrls !== undefined) data.mediaUrls = JSON.stringify(d.mediaUrls);
    if (d.targetAccounts !== undefined) data.targetAccounts = JSON.stringify(d.targetAccounts);
    if (d.recurrence !== undefined) data.recurrence = d.recurrence;
    if (d.recurrenceDays !== undefined)
      data.recurrenceDays = d.recurrenceDays.length ? d.recurrenceDays.join(",") : null;
    if (d.recurrenceTime !== undefined) data.recurrenceTime = d.recurrenceTime || null;
    if (d.scheduledAt !== undefined) data.scheduledAt = d.scheduledAt ? new Date(d.scheduledAt) : null;
    if (d.status !== undefined) data.status = d.status;

    const updated = await db.post.update({ where: { id }, data });
    return NextResponse.json({ post: serializePost(updated) });
  } catch (e: any) {
    console.error("[posts PATCH] error", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;
  const existing = await db.post.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  await db.post.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

// Publier maintenant
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;
  const url = new URL(req.url);
  const action = url.searchParams.get("action");

  if (action === "publish") {
    const existing = await db.post.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    // Réinitialise le statut pour autoriser la publication
    await db.post.update({ where: { id }, data: { status: "scheduled", errorMessage: null } });
    const res = await executePost(id);
    return NextResponse.json(res, { status: res.ok ? 200 : 500 });
  }
  return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
}
