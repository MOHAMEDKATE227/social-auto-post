import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { executePost } from "@/app/api/posts/route";

// Cette route peut être appelée:
//  - par le client (poller toutes les 30s quand un utilisateur est connecté)
//  - par un cron externe (ex: cron-job.org pointant vers cette URL)
// Elle traite TOUTES les publications dues, quel que soit l'utilisateur.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function parseTime(t: string): { h: number; m: number } {
  const [h, m] = t.split(":").map(Number);
  return { h: h || 0, m: m || 0 };
}

// Calcule la prochaine occurrence d'une récurrence
function computeNextOccurrence(
  recurrence: string,
  recurrenceDays: number[],
  recurrenceTime: string | null,
  from: Date
): Date {
  const base = new Date(from);
  if (recurrence === "daily" && recurrenceTime) {
    const { h, m } = parseTime(recurrenceTime);
    const next = new Date(base);
    next.setHours(h, m, 0, 0);
    if (next <= from) next.setDate(next.getDate() + 1);
    return next;
  }
  if (recurrence === "weekly" && recurrenceTime && recurrenceDays.length) {
    const { h, m } = parseTime(recurrenceTime);
    for (let i = 0; i < 8; i++) {
      const candidate = new Date(base);
      candidate.setDate(candidate.getDate() + (i === 0 ? 0 : i));
      candidate.setHours(h, m, 0, 0);
      if (candidate <= from) continue;
      const wd = candidate.getDay();
      if (recurrenceDays.includes(wd)) return candidate;
    }
  }
  // fallback
  const next = new Date(base);
  next.setDate(next.getDate() + 1);
  return next;
}

export async function POST() {
  // Auth: n'importe quel utilisateur connecté peut déclencher le tick
  // (le tick traite tous les utilisateurs, mais nécessite d'être authentifié
  // pour éviter un abus public). En prod, utilisez un cron secret token.
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const now = new Date();
  const due = await db.post.findMany({
    where: {
      status: "scheduled",
      scheduledAt: { lte: now },
    },
    take: 50,
  });

  const processed: string[] = [];
  const failed: { id: string; error: string }[] = [];

  for (const post of due) {
    try {
      const res = await executePost(post.id);
      if (res.ok) processed.push(post.id);
      else failed.push({ id: post.id, error: res.error || "erreur" });

      // Pour les publications récurrentes, avancer à la prochaine occurrence
      if (post.recurrence !== "none") {
        const days = post.recurrenceDays
          ? post.recurrenceDays.split(",").map(Number)
          : [];
        const next = computeNextOccurrence(
          post.recurrence,
          days,
          post.recurrenceTime,
          now
        );
        await db.post.update({
          where: { id: post.id },
          data: { scheduledAt: next, status: "scheduled", errorMessage: null },
        });
      }
    } catch (e: any) {
      console.error("[scheduler] post", post.id, e);
      failed.push({ id: post.id, error: e.message });
    }
  }

  return NextResponse.json({
    now: now.toISOString(),
    processed: processed.length,
    failed: failed.length,
    processedIds: processed,
    failedItems: failed,
  });
}

export async function GET() {
  return POST();
}
