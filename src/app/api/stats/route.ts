import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const [
    total,
    scheduled,
    published,
    failed,
    draft,
    accounts,
    connectedAccounts,
    unreadNotifications,
    todayPosts,
    upcoming,
  ] = await Promise.all([
    db.post.count({ where: { userId: user.id } }),
    db.post.count({ where: { userId: user.id, status: "scheduled" } }),
    db.post.count({ where: { userId: user.id, status: "published" } }),
    db.post.count({ where: { userId: user.id, status: "failed" } }),
    db.post.count({ where: { userId: user.id, status: "draft" } }),
    db.socialAccount.count({ where: { userId: user.id } }),
    db.socialAccount.count({ where: { userId: user.id, isConnected: true } }),
    db.notification.count({ where: { userId: user.id, isRead: false } }),
    db.post.count({
      where: {
        userId: user.id,
        status: "scheduled",
        scheduledAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
    db.post.findMany({
      where: { userId: user.id, status: "scheduled", scheduledAt: { gte: now } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
    }),
  ]);

  // Compteur par provider
  const accountsByProvider = await db.socialAccount.groupBy({
    by: ["provider"],
    where: { userId: user.id },
    _count: true,
  });

  return NextResponse.json({
    counts: {
      total,
      scheduled,
      published,
      failed,
      draft,
      accounts,
      connectedAccounts,
      unreadNotifications,
      todayPosts,
    },
    accountsByProvider: accountsByProvider.map((a) => ({
      provider: a.provider,
      count: a._count,
    })),
    upcoming: upcoming.map((p: any) => ({
      id: p.id,
      title: p.title,
      type: p.type,
      scheduledAt: p.scheduledAt?.toISOString() ?? null,
      recurrence: p.recurrence,
    })),
  });
}
