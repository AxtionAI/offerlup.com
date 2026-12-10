import type { DocumentType } from "@prisma/client";

export const documentTypeOptions: { value: DocumentType; label: string }[] = [
  { value: "PURCHASE_AGREEMENT", label: "Purchase Agreement" },
  { value: "MARKETING_AGREEMENT", label: "Seller Marketing Agreement" },
  { value: "BUYER_FEE_AGREEMENT", label: "Buyer Fee & Escrow Agreement" },
  { value: "ASSIGNMENT_CONTRACT", label: "Assignment of Contract" },
  { value: "JV_AGREEMENT", label: "Joint Venture Agreement" },
  { value: "NOVATION_AGREEMENT", label: "Novation Agreement" },
  { value: "OTHER", label: "Other / Custom Document" },
];

/** Per-type labels for the two primary named parties, shown on the creation form. */
export const PARTY_LABELS: Record<DocumentType, { a: string; b: string }> = {
  PURCHASE_AGREEMENT: { a: "Seller", b: "Buyer" },
  MARKETING_AGREEMENT: { a: "Company (OfferLup)", b: "Seller" },
  BUYER_FEE_AGREEMENT: { a: "Company (OfferLup)", b: "Buyer (winning investor)" },
  ASSIGNMENT_CONTRACT: { a: "Assignor (original buyer)", b: "Assignee (new buyer)" },
  JV_AGREEMENT: { a: "Party A", b: "Party B" },
  NOVATION_AGREEMENT: { a: "Original party (being replaced)", b: "New party" },
  OTHER: { a: "Party A", b: "Party B" },
};

export interface TemplateFields {
  propertyAddress?: string;
  effectiveDate?: string;
  partyAName?: string;
  partyBName?: string;
  purchasePrice?: string;
  /** Buyer's all-in winning bid (purchase price + OfferLup's 6% marketing fee). */
  totalPrice?: string;
  assignmentFee?: string;
  /** OfferLup's 6% fee, paid by the buyer; deposited into escrow (refundable) to get the seller contract. */
  marketingFee?: string;
  /** Seller's guaranteed minimum price (the guaranteed offer). */
  minimumPrice?: string;
  /** Last day of the seller's marketing period. */
  termEndDate?: string;
  earnestMoney?: string;
  closingDate?: string;
  profitSplit?: string;
  additionalTerms?: string;
}

function f(value: string | undefined, placeholder: string) {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : placeholder;
}

function purchaseAgreementTemplate(t: TemplateFields) {
  return `REAL ESTATE PURCHASE AND SALE AGREEMENT

Effective Date: ${f(t.effectiveDate, "[EFFECTIVE DATE]")}

Seller: ${f(t.partyAName, "[SELLER NAME]")}
Buyer: ${f(t.partyBName, "[BUYER NAME]")}
Property: ${f(t.propertyAddress, "[PROPERTY ADDRESS]")}

1. PURCHASE PRICE. Buyer agrees to purchase and Seller agrees to sell the Property for a total purchase price of ${f(t.purchasePrice, "[PURCHASE PRICE]")}, payable at closing in accordance with the terms below.

2. EARNEST MONEY. Buyer shall deposit ${f(t.earnestMoney, "[EARNEST MONEY AMOUNT]")} as earnest money within three (3) business days of the Effective Date, to be held in escrow and applied to the purchase price at closing.

3. CLOSING. Closing shall occur on or before ${f(t.closingDate, "[CLOSING DATE]")}, at a time and location mutually agreed by the parties, unless extended by written agreement.

4. CONDITION OF PROPERTY. The Property is sold "AS-IS, WHERE-IS," with no warranties, express or implied, as to its condition, except as otherwise stated in writing. Buyer shall have the right to inspect the Property prior to closing.

5. TITLE. Seller shall convey marketable title to the Property by general warranty deed, free and clear of all liens and encumbrances except those of record and acceptable to Buyer.

6. DEFAULT. If Buyer defaults, the earnest money may be retained by Seller as liquidated damages. If Seller defaults, Buyer may pursue specific performance or the return of the earnest money, plus any other remedies available at law or equity.

7. ASSIGNMENT. Buyer may assign this Agreement and all rights hereunder without the further consent of Seller, unless otherwise agreed in writing.

8. ENTIRE AGREEMENT. This Agreement constitutes the entire understanding between the parties and supersedes all prior negotiations, representations, or agreements, whether written or oral.

9. GOVERNING LAW. This Agreement shall be governed by the laws of the state in which the Property is located.

${f(t.additionalTerms, "")}

By signing below, each party acknowledges they have read, understood, and agree to be bound by the terms of this Agreement.`;
}

function sellerMarketingAgreementTemplate(t: TemplateFields) {
  return `SELLER MARKETING AGREEMENT

Effective Date: ${f(t.effectiveDate, "[EFFECTIVE DATE]")}

Company: ${f(t.partyAName, "OfferLup")} ("OfferLup")
Seller: ${f(t.partyBName, "[SELLER NAME]")} ("Seller")
Property: ${f(t.propertyAddress, "[PROPERTY ADDRESS]")}

1. ENGAGEMENT. Seller engages OfferLup to market the Property to OfferLup's network of verified real estate investors through OfferLup's online marketplace, including a competitive, ascending-bid auction (the "Services").

2. MINIMUM PRICE. Seller's guaranteed minimum price for the Property is ${f(t.minimumPrice, "[GUARANTEED MINIMUM PRICE]")} (the "Minimum Price"). OfferLup will not present Seller with any bid that would pay Seller less than the Minimum Price. If investors bid more, Seller's price increases accordingly, as shown in Section 4.

3. NO FEE TO SELLER. Seller pays OfferLup no commission, marketing fee, or other charge for the Services. OfferLup is compensated solely by the buyer, through a separate agreement between OfferLup and the buyer. Seller consents to OfferLup receiving that compensation from the buyer.

4. SELLER'S PRICE. Every investor bid is an all-in amount that includes OfferLup's buyer-paid fee of six percent (6%) of Seller's price. Seller's price is the winning bid divided by 1.06, rounded to the nearest dollar, and never less than the Minimum Price. For example, a winning bid of $360,000 pays Seller $339,623.

5. PURCHASE CONTRACT. When the auction closes, OfferLup will introduce Seller to the winning buyer once the buyer has deposited OfferLup's fee into escrow. Seller agrees to sign a purchase and sale agreement with that buyer at Seller's price, on customary as-is terms, and to cooperate in good faith toward closing.

6. MARKETING PERIOD. OfferLup has the exclusive right to market the Property to investors through ${f(t.termEndDate, "[MARKETING PERIOD END DATE]")} (the "Marketing Period"). During the Marketing Period, Seller shall not sell, list, or contract to sell the Property to any investor other than through OfferLup. If no qualifying bid is received by the end of the Marketing Period, this Agreement ends and neither party owes the other anything.

7. NON-CIRCUMVENTION. For twelve (12) months after the Effective Date, Seller shall not sell the Property to any buyer introduced by OfferLup other than through OfferLup.

8. SELLER'S REPRESENTATIONS. Seller represents that Seller owns the Property or has authority to sell it, that the information Seller provided about the Property is accurate to the best of Seller's knowledge, and that Seller will disclose any known material defects as required by law.

9. ENTIRE AGREEMENT. This Agreement is the entire agreement between OfferLup and Seller regarding the Services and may be amended only in a writing signed by both parties.

10. GOVERNING LAW. This Agreement shall be governed by the laws of the state in which the Property is located.

${f(t.additionalTerms, "")}

By signing below, each party acknowledges they have read, understood, and agree to be bound by the terms of this Seller Marketing Agreement.`;
}

function buyerFeeAgreementTemplate(t: TemplateFields) {
  return `BUYER FEE AND ESCROW AGREEMENT

Effective Date: ${f(t.effectiveDate, "[EFFECTIVE DATE]")}

Company: ${f(t.partyAName, "OfferLup")} ("OfferLup")
Buyer: ${f(t.partyBName, "[BUYER NAME]")} ("Buyer")
Property: ${f(t.propertyAddress, "[PROPERTY ADDRESS]")}

1. SERVICES. OfferLup marketed the Property on behalf of its seller under a separate marketing agreement and introduced Buyer to the Property through a competitive bidding process, in which Buyer submitted the winning bid. Buyer acknowledges that OfferLup is the procuring cause of Buyer's opportunity to purchase the Property, and that OfferLup is compensated for the transaction by Buyer, not by the seller.

2. WINNING BID. Buyer's winning bid of ${f(t.totalPrice, "[WINNING BID]")} is an all-in amount made up of (a) the purchase price of ${f(t.purchasePrice, "[PURCHASE PRICE]")} payable to the seller of the Property under a separate purchase agreement, and (b) OfferLup's fee described below. No other fee is owed to OfferLup for this Property.

3. OFFERLUP'S FEE. In consideration of the services above, Buyer shall pay OfferLup a fee equal to six percent (6%) of the purchase price, being ${f(t.marketingFee, "[FEE AMOUNT]")} (the "Marketing Fee"). The Marketing Fee is paid by Buyer, is in addition to the purchase price, and is not deducted from the seller's proceeds.

4. ESCROW DEPOSIT REQUIRED FOR ACCESS. Within two (2) business days after the Effective Date, Buyer shall deposit the full Marketing Fee by wire or other certified funds into escrow held by OfferLup or the escrow or title agent OfferLup designates (the "Escrow Deposit"). OfferLup will introduce Buyer to the seller and provide the purchase contract for the Property only after it receives the Escrow Deposit. If the Escrow Deposit is not received on time, OfferLup may award the Property to another bidder.

5. REFUNDABLE DEPOSIT; RELEASE OF ESCROW. The Escrow Deposit is refundable. It shall be released to OfferLup as its earned Marketing Fee upon the closing of Buyer's purchase of the Property, which shall occur on or before ${f(t.closingDate, "[CLOSING DATE]")} unless extended in writing. If the purchase does not close, the Escrow Deposit shall be refunded to Buyer in full within ten (10) business days after the purchase contract is terminated, subject to Section 6.

6. NON-CIRCUMVENTION. For twelve (12) months after the Effective Date, Buyer shall not, directly or through any affiliate, purchase or contract to purchase the Property other than through OfferLup. If Buyer does, the Marketing Fee is fully earned and immediately payable to OfferLup.

7. BUYER'S DUE DILIGENCE. OfferLup makes no representation or warranty about the Property's condition, value, title, or suitability. Buyer relies solely on its own inspection and due diligence, and OfferLup is not acting as Buyer's attorney, lender, or financial advisor.

8. ENTIRE AGREEMENT. This Agreement is the entire agreement between OfferLup and Buyer regarding the Marketing Fee and supersedes all prior understandings on that subject. It may be amended only in a writing signed by both parties.

9. GOVERNING LAW. This Agreement shall be governed by the laws of the state in which the Property is located.

${f(t.additionalTerms, "")}

By signing below, each party acknowledges they have read, understood, and agree to be bound by the terms of this Buyer Fee and Escrow Agreement.`;
}

function assignmentContractTemplate(t: TemplateFields) {
  return `ASSIGNMENT OF REAL ESTATE PURCHASE AND SALE AGREEMENT

Effective Date: ${f(t.effectiveDate, "[EFFECTIVE DATE]")}

Assignor: ${f(t.partyAName, "[ASSIGNOR NAME]")}
Assignee: ${f(t.partyBName, "[ASSIGNEE NAME]")}
Property: ${f(t.propertyAddress, "[PROPERTY ADDRESS]")}

1. ASSIGNMENT. For good and valuable consideration, Assignor hereby assigns, transfers, and conveys to Assignee all of Assignor's rights, title, and interest in and to the underlying Real Estate Purchase and Sale Agreement for the Property (the "Underlying Agreement"), including the right to purchase the Property on the terms set forth therein.

2. ASSIGNMENT FEE. In consideration for this assignment, Assignee shall pay Assignor an assignment fee of ${f(t.assignmentFee, "[ASSIGNMENT FEE]")}, due and payable at the closing of the Underlying Agreement.

3. ASSUMPTION OF OBLIGATIONS. Assignee hereby accepts this assignment and assumes all of Assignor's obligations under the Underlying Agreement, including the obligation to close on or before ${f(t.closingDate, "[CLOSING DATE]")}, and to pay the remaining purchase price of ${f(t.purchasePrice, "[PURCHASE PRICE]")} in accordance with its terms.

4. REPRESENTATIONS. Assignor represents that it has the full right and authority to make this assignment, that the Underlying Agreement is in full force and effect, and that Assignor has not previously assigned its rights under the Underlying Agreement to any other party.

5. RELEASE. Upon payment of the assignment fee and Assignee's assumption of the Underlying Agreement's obligations, Assignor shall have no further rights or obligations with respect to the Underlying Agreement or the Property.

6. GOVERNING LAW. This Assignment shall be governed by the laws of the state in which the Property is located.

${f(t.additionalTerms, "")}

By signing below, each party acknowledges they have read, understood, and agree to be bound by the terms of this Assignment.`;
}

function jvAgreementTemplate(t: TemplateFields) {
  return `JOINT VENTURE AGREEMENT

Effective Date: ${f(t.effectiveDate, "[EFFECTIVE DATE]")}

Party A: ${f(t.partyAName, "[PARTY A NAME]")}
Party B: ${f(t.partyBName, "[PARTY B NAME]")}
Property / Deal: ${f(t.propertyAddress, "[PROPERTY ADDRESS OR DEAL DESCRIPTION]")}

1. PURPOSE. Party A and Party B (together, the "Venturers") form this joint venture (the "JV") for the sole purpose of acquiring, and if applicable renovating and reselling or otherwise disposing of, the above Property/Deal, on the terms below.

2. CONTRIBUTIONS. Each Venturer's capital, financing, and/or services contribution to the JV shall be as separately documented and agreed in writing by both Venturers.

3. PROFIT AND LOSS SPLIT. Net profits and losses from the JV shall be split as follows: ${f(t.profitSplit, "[PROFIT SPLIT, e.g. 50% Party A / 50% Party B]")}, after repayment of capital contributions and venture expenses.

4. ROLES. The Venturers shall mutually agree on the division of responsibilities (e.g. sourcing, funding, project management, disposition). Neither Venturer may bind the JV to a material obligation without the other's consent.

5. DECISION-MAKING. Major decisions (purchase price, financing terms, sale price, material budget changes) require written agreement of both Venturers. Day-to-day decisions may be delegated by mutual agreement.

6. TERM AND DISSOLUTION. This JV shall terminate upon the earlier of: (a) completion of the disposition of the Property/Deal and final distribution of proceeds, or (b) mutual written agreement of the Venturers to dissolve.

7. NO PARTNERSHIP FOR OTHER PURPOSES. This Agreement creates a joint venture solely for the Property/Deal described above and does not create a general partnership between the Venturers for any other purpose.

8. GOVERNING LAW. This Agreement shall be governed by the laws of the state in which the Property is located.

${f(t.additionalTerms, "")}

By signing below, each party acknowledges they have read, understood, and agree to be bound by the terms of this Joint Venture Agreement.`;
}

function novationAgreementTemplate(t: TemplateFields) {
  return `NOVATION AGREEMENT

Effective Date: ${f(t.effectiveDate, "[EFFECTIVE DATE]")}

Original Party (being replaced): ${f(t.partyAName, "[ORIGINAL PARTY NAME]")}
New Party: ${f(t.partyBName, "[NEW PARTY NAME]")}
Property / Underlying Agreement: ${f(t.propertyAddress, "[PROPERTY ADDRESS]")}

1. BACKGROUND. The Original Party is a party to an existing agreement concerning the Property described above (the "Underlying Agreement"). The parties to this Novation Agreement wish to substitute the New Party in place of the Original Party under the Underlying Agreement, on the terms below.

2. NOVATION. Effective as of the date above, the New Party is substituted for, and assumes all of, the Original Party's rights and obligations under the Underlying Agreement, including the obligation to close on or before ${f(t.closingDate, "[CLOSING DATE]")} for a purchase price of ${f(t.purchasePrice, "[PURCHASE PRICE]")}, as if the New Party had been an original party to the Underlying Agreement.

3. RELEASE OF ORIGINAL PARTY. Upon the New Party's execution of this Novation Agreement and satisfaction of any consideration described below, the Original Party is fully released and discharged from all further obligations and liability under the Underlying Agreement, and the remaining counterparty (if a separate signer to this Agreement) consents to that release.

4. CONSIDERATION. ${f(t.assignmentFee, "[CONSIDERATION, IF ANY, PAID TO ORIGINAL PARTY]")}.

5. CONSENT REQUIRED. This Novation is effective only upon the written signature of the Original Party, the New Party, and any remaining counterparty to the Underlying Agreement whose consent is required for substitution.

6. GOVERNING LAW. This Agreement shall be governed by the laws of the state in which the Property is located.

${f(t.additionalTerms, "")}

By signing below, each party acknowledges they have read, understood, and agree to be bound by the terms of this Novation Agreement.`;
}

export function renderTemplate(type: DocumentType, fields: TemplateFields): string {
  switch (type) {
    case "PURCHASE_AGREEMENT":
      return purchaseAgreementTemplate(fields);
    case "MARKETING_AGREEMENT":
      return sellerMarketingAgreementTemplate(fields);
    case "BUYER_FEE_AGREEMENT":
      return buyerFeeAgreementTemplate(fields);
    case "ASSIGNMENT_CONTRACT":
      return assignmentContractTemplate(fields);
    case "JV_AGREEMENT":
      return jvAgreementTemplate(fields);
    case "NOVATION_AGREEMENT":
      return novationAgreementTemplate(fields);
    case "OTHER":
    default:
      return fields.additionalTerms?.trim() ?? "";
  }
}

export function defaultTitleFor(type: DocumentType, fields: TemplateFields): string {
  const label = documentTypeOptions.find((o) => o.value === type)?.label ?? "Document";
  const address = fields.propertyAddress?.trim();
  return address ? `${label} — ${address}` : label;
}
