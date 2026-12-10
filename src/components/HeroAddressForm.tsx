"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import { formatAddress, resolveTypedAddress, savePrefillAddress, type PrefillAddress } from "@/lib/addressPrefill";

/**
 * Homepage hero address box. Suggests real addresses as the seller types, corrects
 * whatever they typed to the best match on submit, and hands the structured address
 * to the /sell wizard so its address fields are already filled in.
 */
export function HeroAddressForm() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<PrefillAddress | null>(null);
  const [busy, setBusy] = useState(false);

  function go(address: PrefillAddress | null) {
    if (address) savePrefillAddress(address);
    router.push("/sell");
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    // Already picked from the list and not edited since: use it as is.
    if (selected && text === formatAddress(selected)) return go(selected);

    setBusy(true);
    try {
      const corrected = await resolveTypedAddress(text);
      if (corrected) {
        setText(formatAddress(corrected));
        return go(corrected);
      }
      // No match: carry over what they typed so they can fix it on the next page.
      go(text.trim() ? { addressLine1: text.trim(), city: "", state: "", zip: "", county: "" } : null);
    } catch {
      go(text.trim() ? { addressLine1: text.trim(), city: "", state: "", zip: "", county: "" } : null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      action="/sell"
      onSubmit={onSubmit}
      className="mt-6 flex max-w-[600px] flex-col gap-2 sm:flex-row sm:gap-0 sm:rounded-full sm:bg-white sm:p-1.5 sm:shadow-[0_10px_30px_rgba(16,23,46,0.10)] lg:mt-8"
    >
      <label htmlFor="hero-address" className="sr-only">
        Property address
      </label>
      <div className="w-full">
        <AddressAutocomplete
          id="hero-address"
          name="address"
          value={text}
          onChange={(v) => {
            setText(v);
            setSelected(null);
          }}
          onAddressSelect={(addr) => {
            setSelected(addr);
            setText(formatAddress(addr));
          }}
          placeholder="Enter your property address"
          className="h-14 w-full rounded-full border border-[#E3DCCF] bg-white px-5 text-base text-[#10172E] outline-none focus:border-[#203D9E] focus:ring-2 focus:ring-[#203D9E]/15 sm:border-0 sm:bg-transparent sm:focus:ring-0 lg:text-[17px]"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="h-14 shrink-0 whitespace-nowrap rounded-full bg-[#E2531F] px-7 text-lg font-bold text-white transition hover:bg-[#C8451A] disabled:opacity-70 lg:text-[17px]"
      >
        {busy ? "Finding your home…" : "Get my offer"}
      </button>
    </form>
  );
}
