import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { settleAuctionIfNeeded } from "@/lib/auction";
import { redactOwnerIdentity } from "@/lib/batchdata";

const AUCTION_VISIBLE_STATUSES = ["AUCTION_LIVE", "AUCTION_ENDED", "AWARDED", "CONTRACT_SIGNED", "CLOSED"];

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await settleAuctionIfNeeded(id);

  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      photos: { orderBy: { sortOrder: "asc" } },
      bids: { orderBy: { amount: "desc" }, include: { investor: { select: { id: true, fullName: true, email: true } } } },
      seller: { select: { fullName: true, email: true, phone: true } },
      awardedInvestor: { select: { fullName: true, email: true, phone: true } },
      enrichment: true,
    },
  });

  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (session.role === "SELLER" && property.sellerId !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (session.role === "INVESTOR" && !AUCTION_VISIBLE_STATUSES.includes(property.status)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Seller and investor identities, and the county owner-of-record / name-mismatch flag,
  // are only meant for internal (admin) review and the seller's own listing — exposing them
  // to the other side of the deal would let buyers and sellers route around OfferLup entirely.
  const isAdmin = session.role === "ADMIN";
  const isOwningSeller = session.role === "SELLER" && property.sellerId === session.userId;

  const responseProperty = {
    ...property,
    seller: isAdmin || isOwningSeller ? property.seller : null,
    awardedInvestor: isAdmin ? property.awardedInvestor : null,
    bids: property.bids.map((bid) => ({
      ...bid,
      investor: isAdmin || (session.role === "INVESTOR" && session.userId === bid.investorId) ? bid.investor : { id: bid.investor.id },
    })),
    enrichment:
      isAdmin || !property.enrichment
        ? property.enrichment
        : { ...property.enrichment, data: redactOwnerIdentity(property.enrichment.data) },
  };

  return NextResponse.json({ property: responseProperty });
}
