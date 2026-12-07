import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const document = await prisma.document.findUnique({
    where: { id },
    include: { signers: true, property: { select: { addressLine1: true, city: true, state: true } }, createdBy: { select: { fullName: true, email: true } } },
  });
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const canManage = session.role === "ADMIN" || document.createdById === session.userId;
  const canView = canManage || document.signers.some((s) => s.userId === session.userId);
  if (!canView) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // A signer's raw token is their private capability link — only the
  // creator/admin (who already sent it to them out-of-band) may see it again
  // here, e.g. to reopen/resend it. Every other viewer gets the token blanked.
  const signers = document.signers.map((s) => (canManage ? s : { ...s, token: "" }));

  return NextResponse.json({ document: { ...document, signers }, canManage });
}
