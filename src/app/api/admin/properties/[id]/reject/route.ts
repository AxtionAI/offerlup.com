import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const property = await prisma.property.update({
    where: { id },
    data: { status: "REJECTED", rejectionReason: body.reason ?? "Doesn't meet current buy criteria." },
  });

  const notifyInput: NotifyInput = {
    userId: property.sellerId,
    category: "STAGE_UPDATE",
    title: "Update on your submission",
    body: `We're not able to make an offer on ${property.addressLine1} right now: ${property.rejectionReason}`,
    link: `/seller/properties/${property.id}`,
    whatsapp: { template: "offerlup_stage_update", params: [property.addressLine1, "not moving forward"] },
  };
  await createNotification(prisma, notifyInput);
  after(() => dispatchExternalChannels(notifyInput));

  return NextResponse.json({ property });
}
