import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { notifyDocumentSent } from "@/lib/documents";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const document = await prisma.document.findUnique({ where: { id }, include: { signers: true } });
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const canSend = session.role === "ADMIN" || document.createdById === session.userId;
  if (!canSend) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (document.status !== "DRAFT") {
    return NextResponse.json({ error: "Only a draft document can be sent." }, { status: 400 });
  }

  const updated = await prisma.document.update({
    where: { id },
    data: { status: "SENT", sentAt: new Date() },
    include: { signers: true },
  });

  after(() => notifyDocumentSent(updated.title, updated.signers));

  return NextResponse.json({ document: updated });
}
