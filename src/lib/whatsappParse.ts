/**
 * Best-effort extraction of property details from a free-text WhatsApp
 * deal post. This is a heuristic, not a guarantee — off-market posts are
 * unstructured ("🔥 3/2 in Tampa, asking 220k, needs work") and will often
 * only partially match. Anything not confidently found is left undefined
 * so the admin fills it in by hand when converting the lead into a real
 * listing; nothing here is ever treated as final data.
 */
export type ParsedWhatsAppDeal = {
  addressLine1?: string;
  city?: string;
  state?: string;
  zip?: string;
  price?: number;
  beds?: number;
  baths?: number;
  sqft?: number;
};

const ADDRESS_WITH_COMMAS =
  /(\d{1,6}\s+[A-Za-z0-9.'#-]+(?:\s+[A-Za-z0-9.'#-]+){0,5}),\s*([A-Za-z\s.'-]{2,40}),\s*([A-Z]{2})\s*(\d{5})/;

const ADDRESS_LOOSE =
  /(\d{1,6}\s+[A-Za-z0-9.'#-]+(?:\s+[A-Za-z0-9.'#-]+){0,5})\s+([A-Za-z.'-]{2,25}(?:\s[A-Za-z.'-]{2,25})?)\s+([A-Z]{2})\s+(\d{5})/;

function parseAddress(text: string): Pick<ParsedWhatsAppDeal, "addressLine1" | "city" | "state" | "zip"> {
  const match = text.match(ADDRESS_WITH_COMMAS) ?? text.match(ADDRESS_LOOSE);
  if (!match) return {};
  return {
    addressLine1: match[1].trim(),
    city: match[2].trim(),
    state: match[3].toUpperCase(),
    zip: match[4],
  };
}

function parsePrice(text: string): number | undefined {
  const match = text.match(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d+)?)\s*([kK])?/);
  if (!match) return undefined;
  let value = parseFloat(match[1].replace(/,/g, ""));
  if (match[2]) value *= 1000;
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

function parseBedsBaths(text: string): Pick<ParsedWhatsAppDeal, "beds" | "baths"> {
  const combo = text.match(/(\d+(?:\.\d+)?)\s*(?:bd|bed)[a-z]*\s*\/?\s*(\d+(?:\.\d+)?)\s*(?:ba|bath)/i);
  if (combo) return { beds: Math.round(Number(combo[1])), baths: Number(combo[2]) };

  const slash = text.match(/\b(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\b/);
  const bedsOnly = text.match(/(\d+(?:\.\d+)?)\s*(?:bed(?:room)?s?|bd)\b/i);
  const bathsOnly = text.match(/(\d+(?:\.\d+)?)\s*(?:bath(?:room)?s?|ba)\b/i);

  if (bedsOnly || bathsOnly) {
    return {
      beds: bedsOnly ? Math.round(Number(bedsOnly[1])) : undefined,
      baths: bathsOnly ? Number(bathsOnly[1]) : undefined,
    };
  }
  if (slash) return { beds: Math.round(Number(slash[1])), baths: Number(slash[2]) };
  return {};
}

function parseSqft(text: string): number | undefined {
  const match = text.match(/([\d,]{3,6})\s*(?:sq\.?\s?ft\.?|sqft|square feet)/i);
  if (!match) return undefined;
  const value = parseInt(match[1].replace(/,/g, ""), 10);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function parseWhatsAppDeal(text: string): ParsedWhatsAppDeal {
  if (!text.trim()) return {};
  return {
    ...parseAddress(text),
    price: parsePrice(text),
    ...parseBedsBaths(text),
    sqft: parseSqft(text),
  };
}
