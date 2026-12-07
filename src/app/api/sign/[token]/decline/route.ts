import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { declineSubmitSchema } from "@/lib/validation";
import { notifyDocumentDeclined } from "@/lib/documents";

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = declineSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const signer = await prisma.documentSigner.findUnique({ where: { token } });
  if (!signer) return NextResponse.json({ error: "This signing link is invalid." }, { status: 404 });
  if (signer.status === "SIGNED") {
    return NextResponse.json({ error: "You've already signed this document." }, { status: 400 });
  }

  const reason = parsed.data.reason || null;

  await prisma.documentSigner.update({
    where: { id: signer.id },
    data: { status: "DECLINED", declinedAt: new Date(), declineReason: reason },
  });
  const updatedDocument = await prisma.document.update({
    where: { id: signer.documentId },
    data: { status: "DECLINED" },
  });

  after(() => notifyDocumentDeclined(updatedDocument.id, signer.name, reason));

  return NextResponse.json({ ok: true });
}
