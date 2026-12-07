"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatusPill } from "@/components/StatusPill";
import { documentTypeOptions } from "@/lib/documentTemplates";

type DocumentRow = {
  id: string;
  type: string;
  title: string;
  status: string;
  createdAt: string;
  property: { addressLine1: string } | null;
  createdBy: { fullName: string };
  signers: { id: string; name: string; status: string }[];
};

export function DocumentsList({ basePath }: { basePath: string }) {
  const [documents, setDocuments] = useState<DocumentRow[] | null>(null);

  useEffect(() => {
    fetch("/api/documents")
      .then((res) => res.json())
      .then((data) => setDocuments(data.documents ?? []));
  }, []);

  if (!documents) return <p className="text-sm text-ink-400">Loading…</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink-900">Documents</h1>
        <Link href={`${basePath}/new`} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          New Document
        </Link>
      </div>

      {documents.length === 0 ? (
        <p className="mt-6 text-sm text-ink-400">No documents yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
              <tr>
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Signers</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-ink-50/50">
                  <td className="px-5 py-3">
                    <Link href={`${basePath}/${doc.id}`} className="font-semibold text-ink-900 hover:underline">
                      {doc.title}
                    </Link>
                    {doc.property && <p className="text-xs text-ink-400">{doc.property.addressLine1}</p>}
                  </td>
                  <td className="px-5 py-3 text-ink-600">{documentTypeOptions.find((o) => o.value === doc.type)?.label ?? doc.type}</td>
                  <td className="px-5 py-3 text-ink-600">
                    {doc.signers.filter((s) => s.status === "SIGNED").length}/{doc.signers.length} signed
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill status={doc.status} />
                  </td>
                  <td className="px-5 py-3 text-ink-500">{new Date(doc.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
