import type { DocumentType } from "@prisma/client";

export const documentTypeOptions: { value: DocumentType; label: string }[] = [
  { value: "PURCHASE_AGREEMENT", label: "Purchase Agreement" },
  { value: "ASSIGNMENT_CONTRACT", label: "Assignment of Contract" },
  { value: "JV_AGREEMENT", label: "Joint Venture Agreement" },
  { value: "NOVATION_AGREEMENT", label: "Novation Agreement" },
  { value: "OTHER", label: "Other / Custom Document" },
];

/** Per-type labels for the two primary named parties, shown on the creation form. */
export const PARTY_LABELS: Record<DocumentType, { a: string; b: string }> = {
  PURCHASE_AGREEMENT: { a: "Seller", b: "Buyer" },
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
  assignmentFee?: string;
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
