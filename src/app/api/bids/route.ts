import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { bidSchema } from "@/lib/validation";
import { settleAuctionIfNeeded } from "@/lib/auction";
import { investorStartingPrice, splitWinningBid } from "@/lib/offer";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "@/lib/notify";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "INVESTOR") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = bidSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bid" }, { status: 400 });
  }
  const { propertyId, amount } = parsed.data;

  const hasVerifiedFunds = await prisma.proofOfFunds.findFirst({
    where: { investorId: session.userId, status: "VERIFIED" },
  });
  if (!hasVerifiedFunds) {
    return NextResponse.json(
      { error: "You need at least one verified Proof of Funds on file before bidding." },
      { status: 403 }
    );
  }

  await settleAuctionIfNeeded(propertyId);

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { bids: { orderBy: { amount: "desc" } } },
  });
  if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });
  if (property.status !== "AUCTION_LIVE") {
    return NextResponse.json({ error: "This auction is not currently live." }, { status: 400 });
  }
  if (property.auctionEndsAt && property.auctionEndsAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: "This auction has just ended." }, { status: 400 });
  }

  const currentTop = property.bids[0];
  // Every bid must cover the seller's guaranteed offer plus OfferLup's full 6% marketing fee,
  // even on auctions opened before the fee was built into the starting bid.
  const minRequired = Math.max(
    currentTop ? currentTop.amount + property.minBidIncrement : property.startingBid ?? 0,
    investorStartingPrice(property.offerPrice ?? 0)
  );

  if (amount < minRequired) {
    return NextResponse.json(
      { error: `Your bid must be at least $${minRequired.toLocaleString()}.` },
      { status: 400 }
    );
  }

  // Sellers see their own payout (the bid minus OfferLup's 6%), not the investor's all-in bid.
  const { sellerPayout } = splitWinningBid(amount, property.offerPrice);
  const notifyInputs: NotifyInput[] = [];

  const bid = await prisma.$transaction(async (tx) => {
    await tx.bid.updateMany({
      where: { propertyId, status: { in: ["ACTIVE", "WINNING"] } },
      data: { status: "OUTBID" },
    });

    const newBid = await tx.bid.create({
      data: {
        propertyId,
        investorId: session.userId,
        amount,
        status: "WINNING",
      },
    });

    if (currentTop && currentTop.investorId !== session.userId) {
      const outbidInput: NotifyInput = {
        userId: currentTop.investorId,
        category: "OUTBID",
        title: "You've been outbid",
        body: `Someone bid $${amount.toLocaleString()} on ${property.addressLine1}. Jump back in before the clock runs out.`,
        link: `/investor/auctions/${propertyId}`,
        whatsapp: { template: "offerlup_outbid", params: [property.addressLine1, amount.toLocaleString()] },
      };
      await createNotification(tx, outbidInput);
      notifyInputs.push(outbidInput);
    }

    const sellerInput: NotifyInput = {
      userId: property.sellerId,
      category: "BID",
      title: "New bid on your property",
      body: `A new investor bid on ${property.addressLine1} puts your payout at $${sellerPayout.toLocaleString()}.`,
      link: `/seller/properties/${propertyId}`,
      smsBody: `OfferLup: New bid on ${property.addressLine1}. Your payout is now $${sellerPayout.toLocaleString()}.`,
      whatsapp: { template: "offerlup_new_bid", params: [property.addressLine1, sellerPayout.toLocaleString()] },
    };
    await createNotification(tx, sellerInput);
    notifyInputs.push(sellerInput);

    return newBid;
  });

  after(() => Promise.allSettled(notifyInputs.map((input) => dispatchExternalChannels(input))));

  return NextResponse.json({ bid });
}
