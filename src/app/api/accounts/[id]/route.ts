import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;
  const acc = await db.socialAccount.findFirst({ where: { id, userId: user.id } });
  if (!acc) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  await db.socialAccount.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const acc = await db.socialAccount.findFirst({ where: { id, userId: user.id } });
  if (!acc) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const updated = await db.socialAccount.update({
    where: { id },
    data: { isConnected: body.isConnected ?? !acc.isConnected },
  });
  return NextResponse.json({ ok: true });
}
