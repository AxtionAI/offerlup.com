import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { scoreMatch } from "@/lib/matching";
import { investorStartingPrice } from "@/lib/offer";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "@/lib/notify";

const MATCH_NOTIFY_THRESHOLD = 60;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const property = await prisma.property.findUnique({ where: { id } });
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (property.status !== "OFFER_READY") {
    return NextResponse.json({ error: "Only properties with a ready offer can be auctioned." }, { status: 400 });
  }

  const body = await req.json();
  const durationHours = Number(body.durationHours) || 48;
  // Bidding opens at the seller's guaranteed offer plus OfferLup's 6%. An admin may open
  // higher, never lower, so the opening bid always covers the seller's locked-in offer.
  const startingBid = Math.max(Number(body.startingBid) || 0, investorStartingPrice(property.offerPrice ?? 0));
  const minBidIncrement = Number(body.minBidIncrement) || 500;

  const auctionStartsAt = new Date();
  const auctionEndsAt = new Date(auctionStartsAt.getTime() + durationHours * 60 * 60 * 1000);

  const updated = await prisma.property.update({
    where: { id },
    data: {
      status: "AUCTION_LIVE",
      auctionStartsAt,
      auctionEndsAt,
      startingBid,
      minBidIncrement,
    },
  });

  const notifyInputs: NotifyInput[] = [
    {
      userId: property.sellerId,
      category: "STAGE_UPDATE",
      title: "Investors are now bidding on your property",
      body: `${property.addressLine1} went live to our investor network. Your guaranteed offer is locked in, and if investors bid higher, your payout goes up.`,
      link: `/seller/properties/${property.id}`,
      whatsapp: { template: "offerlup_stage_update", params: [property.addressLine1, "live for investor bidding"] },
    },
  ];

  const activeBuyBoxes = await prisma.buyBox.findMany({
    where: { active: true },
    include: { markets: true },
  });
  const matchedInvestorIds = new Set<string>();
  for (const buyBox of activeBuyBoxes) {
    if (matchedInvestorIds.has(buyBox.investorId)) continue;
    if (scoreMatch(buyBox, updated) >= MATCH_NOTIFY_THRESHOLD) {
      matchedInvestorIds.add(buyBox.investorId);
      notifyInputs.push({
        userId: buyBox.investorId,
        category: "NEW_MATCH",
        title: "New property matches your buy box",
        body: `${property.addressLine1} (${property.city}, ${property.state}) just went live for bidding and fits "${buyBox.name}".`,
        link: `/investor/auctions/${property.id}`,
        whatsapp: {
          template: "offerlup_new_match",
          params: [property.addressLine1, `$${(updated.startingBid ?? 0).toLocaleString()}`],
        },
      });
    }
  }

  await Promise.all(notifyInputs.map((input) => createNotification(prisma, input)));
  after(() => Promise.allSettled(notifyInputs.map((input) => dispatchExternalChannels(input))));

  return NextResponse.json({ property: updated });
}
