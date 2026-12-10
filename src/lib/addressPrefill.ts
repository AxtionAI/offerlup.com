// Hand-off of a seller's address from the homepage hero to the /sell wizard.
// Kept in sessionStorage (not the URL) so home addresses don't end up in links,
// browser history, or analytics.

export type PrefillAddress = {
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  county: string;
};

const KEY = "offerlup:sell-address";

export function savePrefillAddress(address: PrefillAddress) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(address));
  } catch {
    // Storage can be unavailable (private mode, quota); the seller just types it again.
  }
}

/** Reads and clears the saved address, so a later visit to /sell starts blank. */
export function takePrefillAddress(): PrefillAddress | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as Partial<PrefillAddress>;
    if (!parsed.addressLine1) return null;
    return {
      addressLine1: parsed.addressLine1 ?? "",
      city: parsed.city ?? "",
      state: parsed.state ?? "",
      zip: parsed.zip ?? "",
      county: parsed.county ?? "",
    };
  } catch {
    return null;
  }
}

export function formatAddress(a: PrefillAddress) {
  return [a.addressLine1, a.city, [a.state, a.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/**
 * Corrects free-typed text to the best-matching real US street address using the
 * existing Google Places endpoints. Returns null if nothing matches.
 */
export async function resolveTypedAddress(text: string): Promise<PrefillAddress | null> {
  const input = text.trim();
  if (input.length < 3) return null;
  const sessionToken = crypto.randomUUID();
  const res = await fetch(
    `/api/places/autocomplete?input=${encodeURIComponent(input)}&sessionToken=${sessionToken}`
  );
  if (!res.ok) return null;
  const { suggestions } = (await res.json()) as { suggestions?: { placeId: string }[] };
  const top = suggestions?.[0];
  if (!top) return null;
  const details = await fetch(
    `/api/places/details?placeId=${encodeURIComponent(top.placeId)}&sessionToken=${sessionToken}`
  );
  if (!details.ok) return null;
  const { address } = (await details.json()) as { address?: PrefillAddress };
  return address?.addressLine1 ? address : null;
}
