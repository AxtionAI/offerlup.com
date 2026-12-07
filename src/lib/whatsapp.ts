import crypto from "crypto";
import { toE164 } from "./sms";
import { prisma } from "./prisma";
import { hashPassword } from "./auth";

const WHATSAPP_LEAD_SELLER_EMAIL = "whatsapp-leads@offerlup.internal";

const GRAPH_VERSION = "v21.0";

/**
 * Meta requires outside-the-24-hour-window (i.e. business-initiated, not a
 * reply) messages to use a pre-approved template — free-form text is only
 * allowed as a reply within 24h of the user last messaging us, which none of
 * our notifications are. Every notification category below maps to a
 * template name that must be created and approved in Meta Business Manager
 * before real sends will succeed; until then (or with no credentials at
 * all), this logs instead of calling the API.
 */
export type WhatsAppTemplate =
  | "offerlup_new_bid"
  | "offerlup_outbid"
  | "offerlup_auction_won"
  | "offerlup_auction_lost"
  | "offerlup_new_match"
  | "offerlup_stage_update"
  | "offerlup_admin_alert"
  | "offerlup_document";

export async function sendWhatsAppTemplate(toPhone: string, template: WhatsAppTemplate, params: string[]) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE ?? "en_US";

  const to = toE164(toPhone);
  if (!to) {
    console.log(`[whatsapp:dev] Skipping message — unparseable phone number: ${toPhone}`);
    return;
  }

  if (!accessToken || !phoneNumberId) {
    console.log(`[whatsapp:dev] Template "${template}" to ${to} with params ${JSON.stringify(params)}`);
    return;
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to.replace("+", ""),
      type: "template",
      template: {
        name: template,
        language: { code: language },
        components: [
          {
            type: "body",
            parameters: params.map((text) => ({ type: "text", text })),
          },
        ],
      },
    }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    console.error(`[whatsapp] Meta Cloud API send failed (${res.status}): ${errorBody}`);
  }
}

/**
 * Verifies Meta's `X-Hub-Signature-256` header against the raw request body
 * using the app secret, so nobody can forge inbound webhook calls against
 * our own endpoint. Must run against the exact raw bytes Meta signed —
 * verify before any JSON.parse of the body.
 */
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret) {
    console.warn("[whatsapp] WHATSAPP_APP_SECRET not set — skipping webhook signature verification (dev only)");
    return true;
  }
  if (!signatureHeader?.startsWith("sha256=")) return false;

  const expected = crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const provided = signatureHeader.slice("sha256=".length);
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"));
}

/**
 * Inbound media (photos attached to a WhatsApp message) arrive as a media
 * ID, not a URL — this resolves it to a short-lived, auth-gated download
 * URL, then downloads the bytes in the same call since that URL requires
 * the same bearer token and expires quickly.
 */
export async function downloadWhatsAppMedia(mediaId: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!accessToken) {
    console.warn("[whatsapp] WHATSAPP_ACCESS_TOKEN not set — cannot download inbound media");
    return null;
  }

  const metaRes = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${mediaId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!metaRes.ok) {
    console.error(`[whatsapp] media lookup failed (${metaRes.status}) for ${mediaId}`);
    return null;
  }
  const meta = (await metaRes.json()) as { url?: string; mime_type?: string };
  if (!meta.url) return null;

  const fileRes = await fetch(meta.url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!fileRes.ok) {
    console.error(`[whatsapp] media download failed (${fileRes.status}) for ${mediaId}`);
    return null;
  }
  const buffer = Buffer.from(await fileRes.arrayBuffer());
  return { buffer, contentType: meta.mime_type ?? fileRes.headers.get("content-type") ?? "image/jpeg" };
}

/**
 * Properties converted from a WhatsApp lead don't have a real seller
 * account (the poster in the group isn't a registered OfferLup user) —
 * every `Property` row still needs a `sellerId`, so these are attached to
 * one fixed internal placeholder account instead. The lead's own
 * `fromPhone`/`fromName` and raw message stay on the property/lead for
 * reference if a real seller needs to be identified and billed later.
 */
export async function getOrCreateWhatsAppLeadSeller() {
  const existing = await prisma.user.findUnique({ where: { email: WHATSAPP_LEAD_SELLER_EMAIL } });
  if (existing) return existing;

  return prisma.user.create({
    data: {
      email: WHATSAPP_LEAD_SELLER_EMAIL,
      fullName: "WhatsApp Lead Import",
      passwordHash: await hashPassword(crypto.randomBytes(32).toString("hex")), // unusable login — this account never signs in
      role: "SELLER",
    },
  });
}
