import { conditionTiers } from "@/lib/validation";

/**
 * Offer pricing model.
 *
 * The guaranteed cash offer sent to a seller is the LOWER of:
 *   1) ARV minus the estimated rehab cost (the "flip math" ceiling), and
 *   2) 80% of the Zillow Estimate (a 20% discount, used as a market sanity cap).
 *
 * This number is the seller's guaranteed minimum, locked in before the auction starts.
 * Investors then compete in an ascending auction; bids above the opening price raise
 * the seller's payout (see splitWinningBid below).
 */
export function calculateOfferPrice(afterRepairValue: number, rehabCost: number, zillowEstimate: number) {
  const flipMathOffer = afterRepairValue - rehabCost;
  const zillowDiscountOffer = zillowEstimate * 0.8;
  const offerPrice = Math.max(0, Math.min(flipMathOffer, zillowDiscountOffer));

  return {
    flipMathOffer,
    zillowDiscountOffer,
    offerPrice: Math.round(offerPrice),
    cappedBy: flipMathOffer <= zillowDiscountOffer ? ("ARV_MINUS_REHAB" as const) : ("ZILLOW_DISCOUNT" as const),
  };
}

/**
 * A rough, non-binding offer range shown to the seller on the submission
 * wizard — not the real offer. We only collect one number at this stage (the
 * seller's own sense of current market value), not a true ARV, so we can't
 * run the real ARV-minus-rehab side of calculateOfferPrice here.
 *
 * Instead we anchor the range at the same 80%-of-market ceiling the real
 * formula uses, and pull the low end down by the condition tier's worst-case
 * rehab percentage — rougher condition means more uncertainty, so a wider
 * discount off that ceiling. (Feeding the same number in as both "ARV" and
 * "Zillow estimate" to the real formula would make the 80% cap dominate
 * regardless of condition and collapse the range to a single point, which is
 * what this avoids.)
 */
export function estimateOfferRange(zillowEstimate: number, maxRehabPct: number) {
  const high = Math.max(0, zillowEstimate * 0.8);
  const low = Math.max(0, high * (1 - maxRehabPct));
  return {
    low: Math.round(low),
    high: Math.round(high),
  };
}

/**
 * BatchData has no rehab-cost field, so admin's rehab-cost input is pre-filled with a rule
 * of thumb: the midpoint of the seller's self-reported condition tier's rehab-percentage
 * range, applied to a market-value proxy (BatchData's estimated value, or the Zillow
 * Estimate as a fallback). Admin can always override before approving.
 */
export function estimateRehabCost(marketValue: number, condition: string) {
  const tier = conditionTiers.find((t) => t.value === condition);
  if (!tier || marketValue <= 0) return 0;
  const midpointPct = (tier.minRehabPct + tier.maxRehabPct) / 2;
  return Math.round(marketValue * midpointPct);
}

/**
 * Auction economics.
 *
 * OfferLup markets the seller's home under a seller marketing agreement (the seller pays
 * nothing) and is compensated by the buyer: a flat 6% fee under a buyer fee & escrow
 * agreement. Investor bids are all-in prices: the 6% is built into every bid and split out
 * on the back end. The winning buyer deposits the fee into OfferLup's escrow (refundable if
 * the deal doesn't close) to get the seller intro and contract, and pays the rest to the
 * seller at closing.
 *
 * - Bidding opens at the seller's guaranteed offer + 6% (investorStartingPrice), and the
 *   bids API rejects anything below that, so the fee is always a full 6%.
 * - A bid of X pays the seller X / 1.06 and OfferLup the remainder (6% of the seller's
 *   price). Higher bids mean a bigger payout for the seller.
 * - The seller's guaranteed offer (locked in by the purchase agreement) is a floor: the
 *   seller never receives less than it. This only matters for bids placed before the 6%
 *   floor was enforced.
 */
export const PLATFORM_FEE_RATE = 0.06;

export function investorStartingPrice(offerPrice: number) {
  return Math.round(offerPrice * (1 + PLATFORM_FEE_RATE));
}

export function splitWinningBid(winningBid: number, offerPrice: number | null | undefined) {
  const proRataPayout = Math.round(winningBid / (1 + PLATFORM_FEE_RATE));
  const sellerPayout = Math.min(winningBid, Math.max(offerPrice ?? 0, proRataPayout));
  return {
    winningBid,
    sellerPayout,
    platformFee: winningBid - sellerPayout,
  };
}

export function formatCurrency(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
