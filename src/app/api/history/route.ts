import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const logs = await db.postLog.findMany({
    where: { userId: user.id },
    orderBy: { publishedAt: "desc" },
    take: 100,
    include: { post: { select: { title: true, type: true } } },
  });

  return NextResponse.json({
    logs: logs.map((l) => ({
      id: l.id,
      postId: l.postId,
      postTitle: l.post?.title ?? "Post supprimé",
      postType: l.post?.type ?? null,
      provider: l.provider,
      status: l.status,
      message: l.message,
      publishedAt: l.publishedAt.toISOString(),
    })),
  });
}
