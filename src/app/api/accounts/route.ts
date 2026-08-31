import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializeAccount } from "@/lib/types";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const accounts = await db.socialAccount.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ accounts: accounts.map(serializeAccount) });
}

const connectSchema = z.object({
  provider: z.enum(["facebook", "whatsapp", "instagram", "telegram"]),
  displayName: z.string().min(1).max(80),
  providerAccountId: z.string().optional(),
  accessToken: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

// Connexion d'un compte.
// En local (sans credentials Meta réelles), on stocke juste les infos saisies
// et on marque le compte comme connecté. En prod, c'est ici qu'on ferait
// l'échange du code OAuth Meta contre un access token.
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  try {
    const body = await req.json();
    const parsed = connectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const acc = await db.socialAccount.create({
      data: {
        userId: user.id,
        provider: d.provider,
        displayName: d.displayName,
        providerAccountId: d.providerAccountId || null,
        accessToken: d.accessToken || null,
        isConnected: true,
        scope: null,
        metadata: d.metadata ? JSON.stringify(d.metadata) : null,
      },
    });
    return NextResponse.json({ account: serializeAccount(acc) });
  } catch (e: any) {
    console.error("[accounts POST]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
