"use client";

import { useEffect, useState, use as usePromise } from "react";
import Link from "next/link";
import { SignaturePad } from "@/components/SignaturePad";
import { BrandLogo } from "@/components/BrandLogo";

type Signer = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "PENDING" | "VIEWED" | "SIGNED" | "DECLINED";
  typedName: string | null;
  signatureImage: string | null;
  signedAt: string | null;
  declineReason: string | null;
};

type DocumentData = {
  id: string;
  type: string;
  title: string;
  content: string;
  status: "DRAFT" | "SENT" | "PARTIALLY_SIGNED" | "COMPLETED" | "DECLINED" | "VOIDED";
  voidReason: string | null;
  property: { addressLine1: string; city: string; state: string } | null;
  signers: Signer[];
};

export default function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = usePromise(params);
  const [signer, setSigner] = useState<Signer | null>(null);
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [declining, setDeclining] = useState(false);
  const [declineReason, setDeclineReason] = useState("");

  async function load() {
    const res = await fetch(`/api/sign/${token}`);
    if (!res.ok) {
      setNotFound(true);
      return;
    }
    const data = await res.json();
    setSigner(data.signer);
    setDocument(data.document);
    setTypedName(data.signer.typedName ?? "");
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function submitSignature() {
    if (!signatureImage) {
      setError("Draw your signature before signing.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sign/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ typedName, signatureImage, agree }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign");
    } finally {
      setBusy(false);
    }
  }

  async function submitDecline() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sign/${token}/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: declineReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to decline");
    } finally {
      setBusy(false);
    }
  }

  if (notFound) {
    return (
      <Shell>
        <p className="text-sm text-red-600">This signing link is invalid or has expired.</p>
      </Shell>
    );
  }

  if (!signer || !document) {
    return (
      <Shell>
        <p className="text-sm text-ink-400">Loading…</p>
      </Shell>
    );
  }

  const alreadySigned = signer.status === "SIGNED";
  const documentDone = document.status === "COMPLETED" || document.status === "VOIDED" || document.status === "DECLINED";
  const canStillAct = !alreadySigned && !documentDone;

  return (
    <Shell>
      <h1 className="text-xl font-extrabold text-ink-900">{document.title}</h1>
      {document.property && (
        <p className="text-sm text-ink-500">
          {document.property.addressLine1}, {document.property.city}, {document.property.state}
        </p>
      )}

      {document.status === "VOIDED" && (
        <Banner tone="amber">This document was voided by the sender{document.voidReason ? `: "${document.voidReason}"` : "."}</Banner>
      )}
      {document.status === "DECLINED" && (
        <Banner tone="amber">A signer declined this document, so no further signatures are needed.</Banner>
      )}
      {document.status === "COMPLETED" && <Banner tone="cash">This document has been fully signed by all parties.</Banner>}
      {alreadySigned && document.status !== "COMPLETED" && (
        <Banner tone="ink">You&apos;ve signed this document. Waiting on the remaining signer(s).</Banner>
      )}

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink-800">{document.content}</pre>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <h2 className="font-bold text-ink-900">Signatures</h2>
        <div className="mt-3 space-y-4">
          {document.signers.map((s) => (
            <div key={s.id} className="flex items-start justify-between gap-4 border-t border-ink-50 pt-3 first:border-t-0 first:pt-0">
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {s.name} <span className="text-ink-400">({s.role.toLowerCase()})</span>
                </p>
                <p className="text-xs text-ink-500">{s.email}</p>
                {s.status === "SIGNED" && s.signedAt && (
                  <p className="mt-1 text-xs text-cash-700">Signed {new Date(s.signedAt).toLocaleString()}</p>
                )}
                {s.status === "DECLINED" && <p className="mt-1 text-xs text-red-600">Declined{s.declineReason ? `: "${s.declineReason}"` : ""}</p>}
              </div>
              {s.status === "SIGNED" && s.signatureImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.signatureImage} alt={`${s.name}'s signature`} className="h-16 w-40 object-contain" />
              ) : (
                <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-500">{s.status.toLowerCase()}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {canStillAct && (
        <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50 p-6">
          <h2 className="font-bold text-ink-900">Sign this document</h2>
          <p className="mt-1 text-xs text-ink-500">
            This is a general-purpose template provided for convenience and is not legal advice. Review the terms carefully before signing.
          </p>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Type your full legal name</span>
            <input
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>

          <div className="mt-4">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Draw your signature</span>
            <SignaturePad onChange={setSignatureImage} />
          </div>

          <label className="mt-4 flex items-start gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
            <span>
              I agree that typing my name and drawing my signature above constitutes a legally binding electronic signature on this document,
              equivalent to a handwritten signature.
            </span>
          </label>

          {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

          <div className="mt-5 flex items-center gap-3">
            <button
              onClick={submitSignature}
              disabled={busy || !agree || !typedName || !signatureImage}
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? "Signing…" : "Sign document"}
            </button>

            {!declining ? (
              <button type="button" onClick={() => setDeclining(true)} className="text-sm font-medium text-ink-500 hover:text-red-600">
                Decline to sign
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <button onClick={submitDecline} disabled={busy} className="text-sm font-semibold text-red-600 hover:text-red-700">
                  Confirm decline
                </button>
                <button type="button" onClick={() => setDeclining(false)} className="text-sm text-ink-500 hover:text-ink-700">
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Banner({ tone, children }: { tone: "amber" | "cash" | "ink"; children: React.ReactNode }) {
  const toneClass =
    tone === "amber" ? "bg-amber-50 text-amber-800 border-amber-200" : tone === "cash" ? "bg-cash-50 text-cash-700 border-cash-200" : "bg-ink-50 text-ink-700 border-ink-200";
  return <div className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${toneClass}`}>{children}</div>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-cream-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="flex items-center gap-2">
          <BrandLogo className="h-9 w-auto" />
        </Link>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
