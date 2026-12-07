"use client";

import { Suspense } from "react";
import { DocumentCreateForm } from "@/components/documents/DocumentCreateForm";

export default function InvestorNewDocumentPage() {
  return (
    <Suspense>
      <DocumentCreateForm basePath="/investor/documents" />
    </Suspense>
  );
}
