import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const BATCHDATA_LOOKUP_URL = "https://api.batchdata.com/api/v1/property/lookup/all-attributes";

type LookupAddress = {
  street: string;
  city: string;
  state: string;
  zip: string;
};

export type BatchDataLookupResult =
  | { status: "MATCHED"; data: Prisma.InputJsonValue }
  | { status: "NO_MATCH" }
  | { status: "ERROR"; errorMessage: string }
  | { status: "NOT_CONFIGURED" };

/**
 * Calls BatchData's property/lookup/all-attributes endpoint directly. Never throws — callers
 * get a typed result back, including on API/network failure, so this can be used from both
 * the background enrichment job and a request/response API route.
 */
export async function lookupProperty(address: LookupAddress): Promise<BatchDataLookupResult> {
  const apiKey = process.env.BATCHDATA_API_KEY;
  if (!apiKey) {
    console.log(`[batchdata:dev] Skipping lookup for ${address.street} — no BATCHDATA_API_KEY set.`);
    return { status: "NOT_CONFIGURED" };
  }

  try {
    const res = await fetch(BATCHDATA_LOOKUP_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ requests: [{ address }] }),
    });

    if (!res.ok) {
      const errorBody = await res.text();
      return { status: "ERROR", errorMessage: `HTTP ${res.status}: ${errorBody.slice(0, 500)}` };
    }

    const json = await res.json();
    const property = json?.results?.properties?.[0] ?? null;

    if (!property) return { status: "NO_MATCH" };
    return { status: "MATCHED", data: property };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { status: "ERROR", errorMessage: message };
  }
}

/**
 * Strips the county owner-of-record's identity (name, mailing address) from a stored
 * BatchData payload before it's sent to anyone other than admin or the submitting seller.
 * Non-identifying fields (ownerOccupied, ownerStatusType) are left in place since they're
 * useful deal signals, not PII — only name/address let someone go find this person directly.
 */
export function redactOwnerIdentity(data: Prisma.JsonValue | null): Prisma.JsonValue | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return data;
  const d = data as Record<string, unknown>;
  if (!d.owner || typeof d.owner !== "object") return data;
  const restOwner = { ...(d.owner as Record<string, unknown>) };
  delete restOwner.fullName;
  delete restOwner.mailingAddress;
  return { ...d, owner: restOwner } as Prisma.JsonValue;
}

/**
 * Looks up a property and stores the result on PropertyEnrichment. Never throws — a BatchData
 * outage or a no-match address should not affect the seller submission flow, which has already
 * completed by the time this runs (see `after()` in the properties POST route).
 */
export async function enrichProperty(propertyId: string, address: LookupAddress) {
  const result = await lookupProperty(address);

  try {
    if (result.status === "NOT_CONFIGURED") return;

    if (result.status === "ERROR") {
      await prisma.propertyEnrichment.upsert({
        where: { propertyId },
        create: { propertyId, status: "ERROR", errorMessage: result.errorMessage },
        update: { status: "ERROR", errorMessage: result.errorMessage, fetchedAt: new Date() },
      });
      return;
    }

    if (result.status === "NO_MATCH") {
      await prisma.propertyEnrichment.upsert({
        where: { propertyId },
        create: { propertyId, status: "NO_MATCH" },
        update: { status: "NO_MATCH", data: undefined, fetchedAt: new Date() },
      });
      return;
    }

    await prisma.propertyEnrichment.upsert({
      where: { propertyId },
      create: { propertyId, status: "MATCHED", data: result.data },
      update: { status: "MATCHED", data: result.data, errorMessage: null, fetchedAt: new Date() },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[batchdata] Enrichment failed for property ${propertyId}: ${message}`);
    await prisma.propertyEnrichment.upsert({
      where: { propertyId },
      create: { propertyId, status: "ERROR", errorMessage: message },
      update: { status: "ERROR", errorMessage: message, fetchedAt: new Date() },
    }).catch(() => {});
  }
}
