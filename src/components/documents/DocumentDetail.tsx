"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatusPill } from "@/components/StatusPill";
import { ConfirmButton } from "@/components/ConfirmButton";
import { documentTypeOptions } from "@/lib/documentTemplates";

type Signer = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  token: string;
  signedAt: string | null;
  signatureImage: string | null;
  declineReason: string | null;
};

type DocumentData = {
  id: string;
  type: string;
  title: string;
  content: string;
  status: string;
  voidReason: string | null;
  property: { addressLine1: string; city: string; state: string } | null;
  createdBy: { fullName: string; email: string };
  signers: Signer[];
};

export function DocumentDetail({ id, basePath }: { id: string; basePath: string }) {
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/documents/${id}`);
    if (!res.ok) {
      setNotFound(true);
      return;
    }
    const data = await res.json();
    setDocument(data.document);
    setCanManage(data.canManage);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${id}/send`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setBusy(false);
    }
  }

  async function voidDocument() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${id}/void`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to void");
    } finally {
      setBusy(false);
    }
  }

  if (notFound) return <p className="text-sm text-red-600">Document not found.</p>;
  if (!document) return <p className="text-sm text-ink-400">Loading…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={basePath} className="text-sm text-ink-500 hover:text-ink-900">
        ← All documents
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">{document.title}</h1>
          <p className="text-sm text-ink-500">
            {documentTypeOptions.find((o) => o.value === document.type)?.label ?? document.type} · Created by {document.createdBy.fullName}
          </p>
          {document.property && (
            <p className="text-sm text-ink-500">
              {document.property.addressLine1}, {document.property.city}, {document.property.state}
            </p>
          )}
        </div>
        <StatusPill status={document.status} />
      </div>

      {document.status === "VOIDED" && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Voided{document.voidReason ? `: "${document.voidReason}"` : "."}
        </div>
      )}

      {canManage && document.status === "DRAFT" && (
        <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50 p-4">
          <p className="text-sm text-ink-700">This document is a draft. Signers won&apos;t be notified until you send it.</p>
          <button onClick={send} disabled={busy} className="mt-3 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? "Sending…" : "Send for signature"}
          </button>
        </div>
      )}

      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <h2 className="font-bold text-ink-900">Signers</h2>
        <div className="mt-3 space-y-4">
          {document.signers.map((s) => (
            <div key={s.id} className="flex items-start justify-between gap-4 border-t border-ink-50 pt-3 first:border-t-0 first:pt-0">
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {s.name} <span className="text-ink-400">({s.role.toLowerCase()})</span>
                </p>
                <p className="text-xs text-ink-500">{s.email}</p>
                {s.status === "SIGNED" && s.signedAt && <p className="mt-1 text-xs text-cash-700">Signed {new Date(s.signedAt).toLocaleString()}</p>}
                {s.status === "DECLINED" && <p className="mt-1 text-xs text-red-600">Declined{s.declineReason ? `: "${s.declineReason}"` : ""}</p>}
                {canManage && document.status !== "DRAFT" && (
                  <Link href={`/sign/${s.token}`} className="mt-1 block text-xs text-brand-700 underline">
                    Open signing link
                  </Link>
                )}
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

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
        <h2 className="font-bold text-ink-900">Document</h2>
        <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink-800">{document.content}</pre>
      </div>

      {canManage && document.status !== "COMPLETED" && document.status !== "VOIDED" && document.status !== "DECLINED" && (
        <div className="mt-6">
          <ConfirmButton
            onConfirm={voidDocument}
            disabled={busy}
            confirmLabel="Confirm void"
            className="rounded-xl border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            Void document
          </ConfirmButton>
        </div>
      )}
    </div>
  );
}
