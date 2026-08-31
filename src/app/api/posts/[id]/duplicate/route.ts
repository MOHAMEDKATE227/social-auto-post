import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializePost } from "@/lib/types";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;

  const original = await db.post.findFirst({ where: { id, userId: user.id } });
  if (!original) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const dup = await db.post.create({
    data: {
      userId: user.id,
      title: `${original.title} (copie)`,
      type: original.type,
      caption: original.caption,
      mediaUrls: original.mediaUrls,
      targetAccounts: original.targetAccounts,
      scheduledAt: null,
      recurrence: "none",
      recurrenceDays: null,
      recurrenceTime: null,
      status: "draft",
    },
  });
  return NextResponse.json({ post: serializePost(dup) });
}
