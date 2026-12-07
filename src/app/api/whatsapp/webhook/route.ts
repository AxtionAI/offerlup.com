import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature, downloadWhatsAppMedia } from "@/lib/whatsapp";
import { parseWhatsAppDeal } from "@/lib/whatsappParse";
import { saveUploadedFile } from "@/lib/upload";
import { notifyAdmins, dispatchExternalChannels } from "@/lib/notify";

const MERGE_WINDOW_MS = 2 * 60 * 1000;

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Meta's one-time webhook verification handshake when you register the callback URL. */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

type WaMessage = {
  from: string;
  id: string;
  type: string;
  text?: { body: string };
  image?: { id: string; mime_type?: string; caption?: string };
  context?: { forwarded?: boolean };
};

/**
 * Meta requires a fast 200 or it will retry (and eventually disable the
 * webhook) — all real work (media download, parsing, notifying admins)
 * happens in `after()`, after the response is already on the wire.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256");
  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: true });
  }

  const messages: WaMessage[] = [];
  const contactNames = new Map<string, string>();

  const entries = (payload as { entry?: unknown[] })?.entry ?? [];
  for (const entry of entries) {
    const changes = (entry as { changes?: unknown[] })?.changes ?? [];
    for (const change of changes) {
      const value = (change as { value?: Record<string, unknown> })?.value;
      if (!value) continue;
      for (const contact of (value.contacts as { wa_id?: string; profile?: { name?: string } }[]) ?? []) {
        if (contact.wa_id && contact.profile?.name) contactNames.set(contact.wa_id, contact.profile.name);
      }
      for (const msg of (value.messages as WaMessage[]) ?? []) {
        messages.push(msg);
      }
    }
  }

  if (messages.length > 0) {
    after(() =>
      Promise.allSettled(messages.map((msg) => processInboundMessage(msg, contactNames.get(msg.from))))
    );
  }

  // Always 200 — a 4xx/5xx here makes Meta retry, which would reprocess
  // already-handled messages once the `after()` work above completes.
  return NextResponse.json({ ok: true });
}

async function processInboundMessage(msg: WaMessage, fromName: string | undefined) {
  if (msg.type !== "text" && msg.type !== "image") return;

  const existing = await prisma.whatsAppLead.findUnique({ where: { waMessageId: msg.id } });
  if (existing) return;

  const text = msg.type === "text" ? msg.text?.body ?? "" : msg.image?.caption ?? "";

  let photoUrl: string | null = null;
  if (msg.type === "image" && msg.image?.id) {
    const media = await downloadWhatsAppMedia(msg.image.id);
    if (media) {
      const ext = EXT_BY_TYPE[media.contentType] ?? "jpg";
      const file = new File([new Uint8Array(media.buffer)], `whatsapp-${msg.id}.${ext}`, { type: media.contentType });
      try {
        photoUrl = await saveUploadedFile(file, "whatsapp-leads");
      } catch (err) {
        console.error(`[whatsapp] failed to save inbound media for ${msg.id}:`, err);
      }
    }
  }

  const mergeTarget = await prisma.whatsAppLead.findFirst({
    where: {
      fromPhone: msg.from,
      status: "NEW",
      propertyId: null,
      receivedAt: { gte: new Date(Date.now() - MERGE_WINDOW_MS) },
    },
    orderBy: { receivedAt: "desc" },
  });

  let lead;
  if (mergeTarget) {
    const combinedText = [mergeTarget.rawText, text].filter(Boolean).join("\n");
    const photoUrls: string[] = JSON.parse(mergeTarget.photoUrls || "[]");
    if (photoUrl) photoUrls.push(photoUrl);
    const parsed = parseWhatsAppDeal(combinedText);

    lead = await prisma.whatsAppLead.update({
      where: { id: mergeTarget.id },
      data: {
        rawText: combinedText,
        photoUrls: JSON.stringify(photoUrls),
        parsedAddress: parsed.addressLine1 ?? mergeTarget.parsedAddress,
        parsedCity: parsed.city ?? mergeTarget.parsedCity,
        parsedState: parsed.state ?? mergeTarget.parsedState,
        parsedZip: parsed.zip ?? mergeTarget.parsedZip,
        parsedPrice: parsed.price ?? mergeTarget.parsedPrice,
        parsedBeds: parsed.beds ?? mergeTarget.parsedBeds,
        parsedBaths: parsed.baths ?? mergeTarget.parsedBaths,
        parsedSqft: parsed.sqft ?? mergeTarget.parsedSqft,
        receivedAt: new Date(),
      },
    });
    // The merged-in message still needs its own row so a later duplicate
    // delivery of *this* message id is recognized and skipped above.
    if (msg.id !== mergeTarget.waMessageId) {
      await prisma.whatsAppLead
        .create({
          data: { waMessageId: msg.id, fromPhone: msg.from, fromName, rawText: text, status: "MERGED" },
        })
        .catch(() => {});
    }
  } else {
    const parsed = parseWhatsAppDeal(text);
    lead = await prisma.whatsAppLead.create({
      data: {
        waMessageId: msg.id,
        fromPhone: msg.from,
        fromName,
        rawText: text || null,
        photoUrls: JSON.stringify(photoUrl ? [photoUrl] : []),
        parsedAddress: parsed.addressLine1,
        parsedCity: parsed.city,
        parsedState: parsed.state,
        parsedZip: parsed.zip,
        parsedPrice: parsed.price,
        parsedBeds: parsed.beds,
        parsedBaths: parsed.baths,
        parsedSqft: parsed.sqft,
      },
    });

    const inputs = await notifyAdmins(prisma, {
      category: "ADMIN_ALERT",
      title: "New off-market deal from WhatsApp",
      body: parsed.addressLine1
        ? `${parsed.addressLine1}, ${parsed.city ?? ""} ${parsed.state ?? ""} needs review.`
        : "A new WhatsApp lead came in and needs review — address wasn't auto-detected.",
      link: `/admin/whatsapp-leads/${lead.id}`,
    });
    await Promise.allSettled(inputs.map((input) => dispatchExternalChannels(input)));
  }
}
