"use client";

import { useEffect, useState, use as usePromise } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Lead = {
  id: string;
  fromPhone: string;
  fromName: string | null;
  rawText: string | null;
  photoUrls: string;
  parsedAddress: string | null;
  parsedCity: string | null;
  parsedState: string | null;
  parsedZip: string | null;
  parsedPrice: number | null;
  parsedBeds: number | null;
  parsedBaths: number | null;
  parsedSqft: number | null;
  status: "NEW" | "CONVERTED" | "DISMISSED";
};

const PROPERTY_TYPES = [
  { value: "SINGLE_FAMILY", label: "Single Family" },
  { value: "MULTI_FAMILY", label: "Multi-Family" },
  { value: "CONDO", label: "Condo" },
  { value: "TOWNHOME", label: "Townhome" },
  { value: "LAND", label: "Land" },
  { value: "MOBILE_HOME", label: "Mobile Home" },
];

const CONDITIONS = [
  { value: "NEEDS_FULL_REHAB", label: "Needs Full Rehab" },
  { value: "NEEDS_MODERATE_WORK", label: "Needs Moderate Work" },
  { value: "LIGHT_COSMETIC", label: "Light Cosmetic" },
  { value: "MOVE_IN_READY", label: "Move-in Ready" },
];

export default function WhatsAppLeadConvertPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = usePromise(params);
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [form, setForm] = useState({
    addressLine1: "",
    city: "",
    state: "",
    zip: "",
    propertyType: "SINGLE_FAMILY",
    condition: "NEEDS_MODERATE_WORK",
    bedrooms: "",
    bathrooms: "",
    squareFeet: "",
    zillowEstimate: "",
    askingPrice: "",
    sellerName: "",
    sellerPhone: "",
  });

  useEffect(() => {
    fetch(`/api/admin/whatsapp-leads/${id}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok) {
          setLoadError(json.error ?? "Lead not found");
          return;
        }
        const l: Lead = json.lead;
        setLead(l);
        setForm((f) => ({
          ...f,
          addressLine1: l.parsedAddress ?? "",
          city: l.parsedCity ?? "",
          state: l.parsedState ?? "",
          zip: l.parsedZip ?? "",
          bedrooms: l.parsedBeds != null ? String(l.parsedBeds) : "",
          bathrooms: l.parsedBaths != null ? String(l.parsedBaths) : "",
          squareFeet: l.parsedSqft != null ? String(l.parsedSqft) : "",
          zillowEstimate: l.parsedPrice != null ? String(l.parsedPrice) : "",
          askingPrice: l.parsedPrice != null ? String(l.parsedPrice) : "",
          sellerName: l.fromName ?? "",
          sellerPhone: l.fromPhone ?? "",
        }));
      })
      .catch(() => setLoadError("Network error — please try again."));
  }, [id]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/admin/whatsapp-leads/${id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error ?? "Failed to create listing");
        return;
      }
      router.push(`/admin/properties/${json.propertyId}`);
    } catch {
      setSubmitError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-red-600">{loadError}</p>
        <Link href="/admin/whatsapp-leads" className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline">
          ← Back to WhatsApp Leads
        </Link>
      </div>
    );
  }

  if (!lead) return <p className="text-sm text-ink-400">Loading…</p>;

  if (lead.status !== "NEW") {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-ink-500">This lead was already {lead.status.toLowerCase()}.</p>
        <Link href="/admin/whatsapp-leads" className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline">
          ← Back to WhatsApp Leads
        </Link>
      </div>
    );
  }

  const photos: string[] = JSON.parse(lead.photoUrls || "[]");

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/whatsapp-leads" className="text-sm font-semibold text-brand-600 hover:underline">
        ← Back to WhatsApp Leads
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold text-ink-900">Create Listing from WhatsApp Lead</h1>
      <p className="mt-1 text-sm text-ink-500">
        Fields below were auto-filled where the message could be parsed. Review and fill in the rest before
        submitting — nothing here is published until you do.
      </p>

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Original Message</p>
        <p className="mt-1 text-xs text-ink-400">From {lead.fromName || lead.fromPhone}</p>
        {lead.rawText && <p className="mt-2 whitespace-pre-wrap text-sm text-ink-700">{lead.rawText}</p>}
        {photos.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {photos.map((url) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt="" className="h-24 w-24 rounded-lg object-cover" />
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-ink-100 bg-white p-6 sm:grid-cols-2">
        <Field label="Street Address" required>
          <input value={form.addressLine1} onChange={(e) => update("addressLine1", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="City" required>
          <input value={form.city} onChange={(e) => update("city", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="State" required>
          <input value={form.state} onChange={(e) => update("state", e.target.value.toUpperCase())} maxLength={2} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="ZIP" required>
          <input value={form.zip} onChange={(e) => update("zip", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="Property Type" required>
          <select value={form.propertyType} onChange={(e) => update("propertyType", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Condition" required>
          <select value={form.condition} onChange={(e) => update("condition", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Bedrooms" required>
          <input value={form.bedrooms} onChange={(e) => update("bedrooms", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="Bathrooms" required>
          <input value={form.bathrooms} onChange={(e) => update("bathrooms", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="Square Feet" required>
          <input value={form.squareFeet} onChange={(e) => update("squareFeet", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="Estimated Market Value" required hint="Your best estimate — used same as a seller-submitted Zestimate">
          <input value={form.zillowEstimate} onChange={(e) => update("zillowEstimate", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="Asking Price">
          <input value={form.askingPrice} onChange={(e) => update("askingPrice", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <div />
        <Field label="Seller / Contact Name" hint="Whoever posted the deal, if known">
          <input value={form.sellerName} onChange={(e) => update("sellerName", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
        <Field label="Seller / Contact Phone">
          <input value={form.sellerPhone} onChange={(e) => update("sellerPhone", e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </Field>
      </div>

      {submitError && <p className="mt-4 text-sm text-red-600">{submitError}</p>}

      <div className="mt-6 flex gap-3">
        <button
          onClick={submit}
          disabled={submitting}
          className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating…" : "Create Listing"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-ink-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  );
}
