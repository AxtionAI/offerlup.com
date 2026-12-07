"use client";

import { Suspense } from "react";
import { DocumentCreateForm } from "@/components/documents/DocumentCreateForm";

export default function AdminNewDocumentPage() {
  return (
    <Suspense>
      <DocumentCreateForm basePath="/admin/documents" />
    </Suspense>
  );
}
