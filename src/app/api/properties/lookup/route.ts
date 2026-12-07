import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { lookupProperty } from "@/lib/batchdata";

const lookupSchema = z.object({
  addressLine1: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(2).max(2),
  zip: z.string().min(1),
});

/**
 * Public, unauthenticated, read-only lookup used by the seller intake wizard to preview a
 * BatchData match as soon as an address is chosen. Does not persist anything — the
 * authoritative server-side enrichment still happens via `enrichProperty()` once the
 * property is actually submitted.
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { addressLine1, city, state, zip } = parsed.data;

  const result = await lookupProperty({ street: addressLine1, city, state: state.toUpperCase(), zip });

  if (result.status === "MATCHED") {
    return NextResponse.json({ status: "MATCHED", data: result.data });
  }
  if (result.status === "ERROR") {
    return NextResponse.json({ status: "ERROR", errorMessage: result.errorMessage });
  }
  return NextResponse.json({ status: result.status });
}
