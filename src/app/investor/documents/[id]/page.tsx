"use client";

import { use as usePromise } from "react";
import { DocumentDetail } from "@/components/documents/DocumentDetail";

export default function InvestorDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = usePromise(params);
  return <DocumentDetail id={id} basePath="/investor/documents" />;
}
