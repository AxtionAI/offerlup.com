"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { documentTypeOptions, PARTY_LABELS, renderTemplate, defaultTitleFor, type TemplateFields } from "@/lib/documentTemplates";

type DocType = (typeof documentTypeOptions)[number]["value"];
type SignerRow = { name: string; email: string; role: "SELLER" | "BUYER" | "ADMIN" | "OTHER"; phone: string };

const emptySigner = (): SignerRow => ({ name: "", email: "", role: "OTHER", phone: "" });

export function DocumentCreateForm({ basePath }: { basePath: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const propertyId = params.get("propertyId") ?? "";
  const initialType = (documentTypeOptions.find((o) => o.value === params.get("type"))?.value ?? "PURCHASE_AGREEMENT") as DocType;

  const [type, setType] = useState<DocType>(initialType);
  const [fields, setFields] = useState<TemplateFields>({});
  const [content, setContent] = useState(renderTemplate(initialType, {}));
  const [title, setTitle] = useState(defaultTitleFor(initialType, {}));
  const [signers, setSigners] = useState<SignerRow[]>([emptySigner(), emptySigner()]);
  const [sendNow, setSendNow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const labels = PARTY_LABELS[type];

  useEffect(() => {
    if (!propertyId) return;
    fetch(`/api/documents/property-context/${propertyId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.property) return;
        const p = data.property;
        // After an auction, the seller is paid the winning bid minus OfferLup's 6% fee,
        // so that becomes the purchase price; before it, the guaranteed offer is.
        const purchasePrice =
          p.winningBidAmount != null && p.platformFeeAmount != null
            ? p.winningBidAmount - p.platformFeeAmount
            : p.offerPrice;
        // OfferLup signs its own agreements: the seller marketing agreement (OfferLup + seller)
        // and the buyer fee & escrow agreement (OfferLup + winning buyer).
        const isSellerMarketing = initialType === "MARKETING_AGREEMENT";
        const isBuyerFee = initialType === "BUYER_FEE_AGREEMENT";
        const offerLupSigns = isSellerMarketing || isBuyerFee;
        const usd = (n: number | null | undefined) => (n ? `$${n.toLocaleString()}` : undefined);
        const nextFields: TemplateFields = {
          propertyAddress: `${p.addressLine1}, ${p.city}, ${p.state} ${p.zip}`,
          partyAName: offerLupSigns ? "OfferLup" : p.seller?.fullName,
          partyBName: isSellerMarketing ? p.seller?.fullName : p.awardedInvestor?.fullName,
          purchasePrice: usd(purchasePrice),
          minimumPrice: usd(p.offerPrice),
          totalPrice: usd(p.winningBidAmount),
          assignmentFee: usd(p.platformFeeAmount),
          marketingFee: usd(p.platformFeeAmount),
        };
        setFields((f) => ({ ...f, ...nextFields }));
        setContent(renderTemplate(initialType, nextFields));
        setTitle(defaultTitleFor(initialType, nextFields));
        setSigners((rows) => {
          const next = [...rows];
          const sellerRow = p.seller
            ? { name: p.seller.fullName, email: p.seller.email, role: "SELLER" as const, phone: p.seller.phone ?? "" }
            : null;
          const buyerRow = p.awardedInvestor
            ? { name: p.awardedInvestor.fullName, email: p.awardedInvestor.email, role: "BUYER" as const, phone: "" }
            : null;
          if (offerLupSigns) next[0] = { name: "OfferLup", email: "", role: "ADMIN", phone: "" };
          else if (sellerRow) next[0] = sellerRow;
          const second = isSellerMarketing ? sellerRow : buyerRow;
          if (second) next[1] = second;
          return next;
        });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  function regenerate() {
    setContent(renderTemplate(type, fields));
    setTitle(defaultTitleFor(type, fields));
  }

  function updateSigner(i: number, patch: Partial<SignerRow>) {
    setSigners((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  const showFields = useMemo(() => {
    switch (type) {
      case "PURCHASE_AGREEMENT":
        return ["purchasePrice", "earnestMoney", "closingDate"] as const;
      case "MARKETING_AGREEMENT":
        return ["minimumPrice", "termEndDate"] as const;
      case "BUYER_FEE_AGREEMENT":
        return ["totalPrice", "purchasePrice", "marketingFee", "closingDate"] as const;
      case "ASSIGNMENT_CONTRACT":
        return ["purchasePrice", "assignmentFee", "closingDate"] as const;
      case "NOVATION_AGREEMENT":
        return ["purchasePrice", "assignmentFee", "closingDate"] as const;
      case "JV_AGREEMENT":
        return ["profitSplit"] as const;
      default:
        return [] as const;
    }
  }, [type]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const validSigners = signers.filter((s) => s.name.trim() && s.email.trim());
      if (validSigners.length === 0) throw new Error("Add at least one signer with a name and email.");

      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, title, content, propertyId: propertyId || undefined, signers: validSigners }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create document");

      if (sendNow) {
        const sendRes = await fetch(`/api/documents/${data.document.id}/send`, { method: "POST" });
        const sendData = await sendRes.json();
        if (!sendRes.ok) throw new Error(sendData.error ?? "Document was saved as a draft, but sending failed.");
      }

      router.push(`${basePath}/${data.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-extrabold text-ink-900">New Document</h1>
      <p className="mt-1 text-sm text-ink-500">
        These templates are a convenient starting point, not legal advice. Have an attorney review contract language before relying on it.
      </p>

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Document type</span>
          <select
            value={type}
            onChange={(e) => {
              const next = e.target.value as DocType;
              setType(next);
              setContent(renderTemplate(next, fields));
              setTitle(defaultTitleFor(next, fields));
            }}
            className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm"
          >
            {documentTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm" />
        </label>

        {type !== "OTHER" && (
          <>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-ink-700">{labels.a}</span>
                <input
                  value={fields.partyAName ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, partyAName: e.target.value }))}
                  className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-ink-700">{labels.b}</span>
                <input
                  value={fields.partyBName ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, partyBName: e.target.value }))}
                  className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm"
                />
              </label>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-medium text-ink-700">Property address (optional)</span>
              <input
                value={fields.propertyAddress ?? ""}
                onChange={(e) => setFields((f) => ({ ...f, propertyAddress: e.target.value }))}
                className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm"
              />
            </label>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {showFields.includes("minimumPrice" as never) && (
                <Field label="Guaranteed minimum price" value={fields.minimumPrice} onChange={(v) => setFields((f) => ({ ...f, minimumPrice: v }))} />
              )}
              {showFields.includes("termEndDate" as never) && (
                <Field label="Marketing period ends" value={fields.termEndDate} onChange={(v) => setFields((f) => ({ ...f, termEndDate: v }))} />
              )}
              {showFields.includes("totalPrice" as never) && (
                <Field label="Winning bid (all-in)" value={fields.totalPrice} onChange={(v) => setFields((f) => ({ ...f, totalPrice: v }))} />
              )}
              {showFields.includes("purchasePrice" as never) && (
                <Field
                  label={type === "BUYER_FEE_AGREEMENT" ? "Purchase price (to seller)" : "Purchase price"}
                  value={fields.purchasePrice}
                  onChange={(v) => setFields((f) => ({ ...f, purchasePrice: v }))}
                />
              )}
              {showFields.includes("marketingFee" as never) && (
                <Field
                  label="6% buyer fee (escrow deposit)"
                  value={fields.marketingFee}
                  onChange={(v) => setFields((f) => ({ ...f, marketingFee: v }))}
                />
              )}
              {showFields.includes("earnestMoney" as never) && (
                <Field label="Earnest money" value={fields.earnestMoney} onChange={(v) => setFields((f) => ({ ...f, earnestMoney: v }))} />
              )}
              {showFields.includes("assignmentFee" as never) && (
                <Field
                  label={type === "NOVATION_AGREEMENT" ? "Consideration" : "Assignment fee"}
                  value={fields.assignmentFee}
                  onChange={(v) => setFields((f) => ({ ...f, assignmentFee: v }))}
                />
              )}
              {showFields.includes("closingDate" as never) && (
                <Field label="Closing date" value={fields.closingDate} onChange={(v) => setFields((f) => ({ ...f, closingDate: v }))} />
              )}
              {showFields.includes("profitSplit" as never) && (
                <Field label="Profit split" value={fields.profitSplit} onChange={(v) => setFields((f) => ({ ...f, profitSplit: v }))} />
              )}
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-medium text-ink-700">Additional terms (optional)</span>
              <textarea
                value={fields.additionalTerms ?? ""}
                onChange={(e) => setFields((f) => ({ ...f, additionalTerms: e.target.value }))}
                rows={2}
                className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm"
              />
            </label>

            <button type="button" onClick={regenerate} className="mt-3 text-xs font-semibold text-brand-700 underline">
              Apply these fields to the document body below
            </button>
          </>
        )}

        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Document body</span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={14}
            className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 font-mono text-xs leading-relaxed"
          />
        </label>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <h2 className="font-bold text-ink-900">Signers</h2>
        <div className="mt-3 space-y-3">
          {signers.map((s, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_120px_1fr_auto]">
              <input placeholder="Name" value={s.name} onChange={(e) => updateSigner(i, { name: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm" />
              <input placeholder="Email" value={s.email} onChange={(e) => updateSigner(i, { email: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm" />
              <select value={s.role} onChange={(e) => updateSigner(i, { role: e.target.value as SignerRow["role"] })} className="rounded-lg border border-ink-200 px-2 py-2 text-sm">
                <option value="SELLER">Seller</option>
                <option value="BUYER">Buyer</option>
                <option value="ADMIN">Admin</option>
                <option value="OTHER">Other</option>
              </select>
              <input
                placeholder="Phone (optional, for SMS)"
                value={s.phone}
                onChange={(e) => updateSigner(i, { phone: e.target.value })}
                className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
              />
              <button type="button" onClick={() => setSigners((rows) => rows.filter((_, idx) => idx !== i))} className="text-sm text-ink-400 hover:text-red-600">
                Remove
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setSigners((rows) => [...rows, emptySigner()])} className="mt-3 text-sm font-semibold text-brand-700 underline">
          + Add signer
        </button>
      </div>

      <label className="mt-6 flex items-center gap-2 text-sm text-ink-700">
        <input type="checkbox" checked={sendNow} onChange={(e) => setSendNow(e.target.checked)} />
        Send to signers immediately after creating
      </label>

      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

      <button onClick={submit} disabled={busy} className="mt-5 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {busy ? "Saving…" : sendNow ? "Create & Send" : "Save as Draft"}
      </button>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value?: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm" />
    </label>
  );
}
