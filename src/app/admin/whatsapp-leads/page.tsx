"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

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
  propertyId: string | null;
  receivedAt: string;
};

function timeAgo(iso: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export default function WhatsAppLeadsPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [tab, setTab] = useState<"NEW" | "CONVERTED" | "DISMISSED">("NEW");
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/whatsapp-leads");
    const json = await res.json();
    if (res.ok) setLeads(json.leads);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => (leads ?? []).filter((l) => l.status === tab), [leads, tab]);
  const newCount = useMemo(() => (leads ?? []).filter((l) => l.status === "NEW").length, [leads]);

  async function dismiss(id: string) {
    setError(null);
    setDismissingId(id);
    try {
      const res = await fetch(`/api/admin/whatsapp-leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dismiss" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to dismiss");
        return;
      }
      setLeads((prev) => prev?.map((l) => (l.id === id ? { ...l, status: "DISMISSED" } : l)) ?? null);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setDismissingId(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">WhatsApp Deal Leads</h1>
          <p className="mt-1 text-sm text-ink-500">
            Off-market deals forwarded from the <span className="font-semibold">Property Source - OFF Market Deals</span>{" "}
            group to your WhatsApp Business number. Nothing here goes live until you convert it into a listing.
          </p>
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        {(["NEW", "CONVERTED", "DISMISSED"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === t ? "bg-brand-600 text-white" : "bg-white text-ink-600 border border-ink-200 hover:bg-ink-50"
            }`}
          >
            {t === "NEW" ? "New" : t === "CONVERTED" ? "Converted" : "Dismissed"}
            {t === "NEW" && newCount > 0 && (
              <span className="ml-2 rounded-full bg-white/20 px-1.5 py-0.5 text-xs">{newCount}</span>
            )}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {leads === null ? (
        <p className="mt-8 text-sm text-ink-400">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-12 text-center">
          <p className="text-ink-500">
            {tab === "NEW" ? "No new leads waiting on review." : `No ${tab.toLowerCase()} leads yet.`}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((lead) => {
            const photos: string[] = JSON.parse(lead.photoUrls || "[]");
            const addressGuess = lead.parsedAddress
              ? `${lead.parsedAddress}, ${lead.parsedCity ?? ""} ${lead.parsedState ?? ""} ${lead.parsedZip ?? ""}`.trim()
              : null;
            return (
              <div key={lead.id} className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm">
                {photos[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos[0]} alt="" className="h-40 w-full object-cover" />
                )}
                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                    {timeAgo(lead.receivedAt)} · {lead.fromName || lead.fromPhone}
                  </p>
                  <p className={`mt-1 font-semibold ${addressGuess ? "text-ink-900" : "text-amber-600"}`}>
                    {addressGuess || "Address not auto-detected"}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-ink-500">
                    {lead.parsedBeds != null && <span>{lead.parsedBeds} bd</span>}
                    {lead.parsedBaths != null && <span>{lead.parsedBaths} ba</span>}
                    {lead.parsedSqft != null && <span>{lead.parsedSqft.toLocaleString()} sqft</span>}
                    {lead.parsedPrice != null && <span>${lead.parsedPrice.toLocaleString()}</span>}
                  </div>
                  {lead.rawText && (
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-xs text-ink-500">{lead.rawText}</p>
                  )}
                  {photos.length > 1 && (
                    <p className="mt-1 text-xs text-ink-400">+{photos.length - 1} more photo{photos.length - 1 === 1 ? "" : "s"}</p>
                  )}

                  {lead.status === "NEW" && (
                    <div className="mt-4 flex gap-2">
                      <Link
                        href={`/admin/whatsapp-leads/${lead.id}`}
                        className="flex-1 rounded-lg bg-brand-600 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-brand-700"
                      >
                        Create Listing
                      </Link>
                      <button
                        onClick={() => dismiss(lead.id)}
                        disabled={dismissingId === lead.id}
                        className="rounded-lg border border-ink-200 px-3 py-2 text-xs font-semibold text-ink-600 hover:bg-ink-50 disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                  {lead.status === "CONVERTED" && lead.propertyId && (
                    <Link
                      href={`/admin/properties/${lead.propertyId}`}
                      className="mt-4 block rounded-lg border border-ink-200 px-3 py-2 text-center text-xs font-semibold text-ink-700 hover:bg-ink-50"
                    >
                      View Listing →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
