"use client";

import { use as usePromise } from "react";
import { DocumentDetail } from "@/components/documents/DocumentDetail";

export default function SellerDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = usePromise(params);
  return <DocumentDetail id={id} basePath="/seller/documents" />;
}
