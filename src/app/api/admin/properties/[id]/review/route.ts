import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateOfferPrice } from "@/lib/offer";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  const property = await prisma.property.findUnique({ where: { id } });
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // A straight cash offer skips the ARV-minus-rehab formula entirely — admin sets the
  // guaranteed offer directly, for cases where ARV/rehab data isn't available or isn't
  // the point (e.g. a quick "Buy Now" on a deal that's obviously worth a fixed number).
  const isCashOffer = body.cashOffer !== undefined;

  let afterRepairValue: number | null = property.afterRepairValue;
  let rehabCost: number | null = property.rehabCost;
  let offerPrice: number;
  let effectiveZillow = property.zillowEstimate;

  if (isCashOffer) {
    const cashOffer = Number(body.cashOffer);
    if (!Number.isFinite(cashOffer) || cashOffer <= 0) {
      return NextResponse.json({ error: "Enter a valid cash offer amount." }, { status: 400 });
    }
    offerPrice = cashOffer;
  } else {
    const parsedArv = Number(body.afterRepairValue);
    const parsedRehab = Number(body.rehabCost);
    const zillowEstimate = body.zillowEstimate !== undefined ? Number(body.zillowEstimate) : undefined;

    if (!Number.isFinite(parsedArv) || !Number.isFinite(parsedRehab)) {
      return NextResponse.json({ error: "Enter a valid ARV and rehab cost." }, { status: 400 });
    }

    afterRepairValue = parsedArv;
    rehabCost = parsedRehab;
    effectiveZillow = zillowEstimate ?? property.zillowEstimate;
    ({ offerPrice } = calculateOfferPrice(parsedArv, parsedRehab, effectiveZillow));
  }

  const updated = await prisma.property.update({
    where: { id },
    data: {
      afterRepairValue,
      rehabCost,
      zillowEstimate: effectiveZillow,
      offerPrice,
      status: "OFFER_READY",
    },
  });

  const notifyInput: NotifyInput = {
    userId: property.sellerId,
    category: "STAGE_UPDATE",
    title: "Your cash offer is ready!",
    body: `We've calculated a guaranteed offer of $${offerPrice.toLocaleString()} for ${property.addressLine1}.`,
    link: `/seller/properties/${property.id}`,
    whatsapp: { template: "offerlup_stage_update", params: [property.addressLine1, "offer is ready"] },
  };
  await createNotification(prisma, notifyInput);
  after(() => dispatchExternalChannels(notifyInput));

  return NextResponse.json({ property: updated });
}
