"use client";

import { Suspense } from "react";
import { DocumentCreateForm } from "@/components/documents/DocumentCreateForm";

export default function SellerNewDocumentPage() {
  return (
    <Suspense>
      <DocumentCreateForm basePath="/seller/documents" />
    </Suspense>
  );
}
