import { after } from "next/server";
import { prisma } from "./prisma";
import { splitWinningBid } from "./offer";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "./notify";

/**
 * This demo has no background worker, so an auction's end is settled lazily:
 * whenever a property is read and its auction window has lapsed, we close it
 * out right then (award the top bid, notify everyone, flip status).
 */
export async function settleAuctionIfNeeded(propertyId: string) {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { bids: { orderBy: { amount: "desc" } } },
  });
  if (!property) return null;
  if (property.status !== "AUCTION_LIVE") return property;
  if (!property.auctionEndsAt || property.auctionEndsAt.getTime() > Date.now()) return property;

  return settleAuction(propertyId);
}

export async function settleAuction(propertyId: string) {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    include: { bids: { orderBy: { amount: "desc" } } },
  });
  if (!property) return null;

  const topBid = property.bids[0];

  if (!topBid) {
    const updated = await prisma.property.update({
      where: { id: propertyId },
      data: { status: "AUCTION_ENDED" },
    });
    const notifyInput: NotifyInput = {
      userId: property.sellerId,
      category: "STAGE_UPDATE",
      title: "Your auction ended with no bids",
      body: `${property.addressLine1} didn't receive investor bids this round. Our team will reach out about next steps.`,
      link: `/seller/properties/${property.id}`,
      whatsapp: { template: "offerlup_stage_update", params: [property.addressLine1, "ended with no bids"] },
    };
    await createNotification(prisma, notifyInput);
    after(() => dispatchExternalChannels(notifyInput));
    return updated;
  }

  const { sellerPayout, platformFee } = splitWinningBid(topBid.amount, property.offerPrice);
  const notifyInputs: NotifyInput[] = [];

  const updated = await prisma.$transaction(async (tx) => {
    await tx.bid.update({ where: { id: topBid.id }, data: { status: "WON" } });
    await tx.bid.updateMany({
      where: { propertyId, id: { not: topBid.id } },
      data: { status: "LOST" },
    });

    const prop = await tx.property.update({
      where: { id: propertyId },
      data: {
        status: "AWARDED",
        awardedInvestorId: topBid.investorId,
        winningBidAmount: topBid.amount,
        platformFeeAmount: platformFee,
      },
    });

    const wonInput: NotifyInput = {
      userId: topBid.investorId,
      category: "AUCTION_WON",
      title: "You won the auction!",
      body: `Your bid of $${topBid.amount.toLocaleString()} won ${property.addressLine1}. It's all-in: $${sellerPayout.toLocaleString()} goes to the seller at closing and $${platformFee.toLocaleString()} is OfferLup's 6% marketing fee. We'll send you a short buyer fee agreement to sign; once your 6% deposit is in OfferLup's escrow (due within 2 business days), we'll connect you with the seller and send the purchase contract. The deposit is refunded if the deal doesn't close.`,
      link: `/investor/auctions/${property.id}`,
      whatsapp: {
        template: "offerlup_auction_won",
        params: [property.addressLine1, topBid.amount.toLocaleString()],
      },
    };
    await createNotification(tx, wonInput);
    notifyInputs.push(wonInput);

    const losers = await tx.bid.findMany({
      where: { propertyId, id: { not: topBid.id } },
      distinct: ["investorId"],
    });
    for (const loser of losers) {
      const lostInput: NotifyInput = {
        userId: loser.investorId,
        category: "AUCTION_LOST",
        title: "Auction closed — you were outbid",
        body: `${property.addressLine1} sold for $${topBid.amount.toLocaleString()}. Keep an eye out for new matches.`,
        link: `/investor/auctions/${property.id}`,
        whatsapp: {
          template: "offerlup_auction_lost",
          params: [property.addressLine1, topBid.amount.toLocaleString()],
        },
      };
      await createNotification(tx, lostInput);
      notifyInputs.push(lostInput);
    }

    const sellerInput: NotifyInput = {
      userId: property.sellerId,
      category: "STAGE_UPDATE",
      title: "Your property was awarded!",
      body: `An investor won the auction for ${property.addressLine1}. Your payout is $${sellerPayout.toLocaleString()}${
        property.offerPrice && sellerPayout > property.offerPrice
          ? `, up from your guaranteed offer of $${property.offerPrice.toLocaleString()}`
          : ""
      }.`,
      link: `/seller/properties/${property.id}`,
      whatsapp: { template: "offerlup_stage_update", params: [property.addressLine1, "awarded to an investor"] },
    };
    await createNotification(tx, sellerInput);
    notifyInputs.push(sellerInput);

    return prop;
  });

  after(() => Promise.allSettled(notifyInputs.map((input) => dispatchExternalChannels(input))));

  return updated;
}
