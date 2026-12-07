import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "@/lib/notify";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const status = body.status === "VERIFIED" ? "VERIFIED" : body.status === "REJECTED" ? "REJECTED" : null;
  if (!status) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  const doc = await prisma.proofOfFunds.update({
    where: { id },
    data: { status, reviewerNote: body.reviewerNote },
  });

  const notifyInput: NotifyInput = {
    userId: doc.investorId,
    category: "ACCOUNT",
    title: status === "VERIFIED" ? "Proof of Funds verified" : "Proof of Funds needs attention",
    body:
      status === "VERIFIED"
        ? `Your ${doc.sourceType} proof of funds ($${doc.fundsAmount.toLocaleString()}) is verified. You're clear to bid.`
        : `Your proof of funds document needs another look: ${doc.reviewerNote ?? "please resubmit."}`,
    link: `/investor/proof-of-funds`,
  };
  await createNotification(prisma, notifyInput);
  after(() => dispatchExternalChannels(notifyInput));

  return NextResponse.json({ doc });
}
