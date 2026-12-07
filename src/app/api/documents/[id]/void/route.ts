import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "@/lib/notify";
import { sendEmail } from "@/lib/email";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  const document = await prisma.document.findUnique({ where: { id }, include: { signers: true } });
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const canVoid = session.role === "ADMIN" || document.createdById === session.userId;
  if (!canVoid) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (document.status === "COMPLETED" || document.status === "VOIDED") {
    return NextResponse.json({ error: "This document can no longer be voided." }, { status: 400 });
  }

  const updated = await prisma.document.update({
    where: { id },
    data: { status: "VOIDED", voidedAt: new Date(), voidReason: reason || null },
    include: { signers: true },
  });

  after(async () => {
    await Promise.allSettled(
      updated.signers.map(async (signer) => {
        const bodyText = `"${updated.title}" was voided by the sender${reason ? `: "${reason}"` : "."}`;
        if (signer.userId) {
          const input: NotifyInput = { userId: signer.userId, category: "DOCUMENT", title: "Document voided", body: bodyText };
          await createNotification(prisma, input);
          await dispatchExternalChannels(input);
        } else {
          await sendEmail(signer.email, "Document voided", `<p>${bodyText}</p>`).catch(() => {});
        }
      })
    );
  });

  return NextResponse.json({ document: updated });
}
