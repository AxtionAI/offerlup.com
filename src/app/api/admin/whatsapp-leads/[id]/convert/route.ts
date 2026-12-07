import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { whatsappLeadConvertSchema } from "@/lib/validation";
import { getOrCreateWhatsAppLeadSeller } from "@/lib/whatsapp";
import { enrichProperty } from "@/lib/batchdata";
import { notifyAdmins, dispatchExternalChannels } from "@/lib/notify";

const CATEGORY_ORDER = ["MAIN", "OTHER"] as const;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const lead = await prisma.whatsAppLead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (lead.status !== "NEW") {
    return NextResponse.json({ error: "This lead was already converted or dismissed" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = whatsappLeadConvertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const data = parsed.data;

  const seller = await getOrCreateWhatsAppLeadSeller();
  const photoUrls: string[] = JSON.parse(lead.photoUrls || "[]");

  const sellerNote = [data.sellerName && `Contact: ${data.sellerName}`, data.sellerPhone && `Phone: ${data.sellerPhone}`]
    .filter(Boolean)
    .join(" · ");
  const rawSourceText = [lead.rawText, sellerNote].filter(Boolean).join("\n\n");

  const property = await prisma.property.create({
    data: {
      sellerId: seller.id,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2 || null,
      city: data.city,
      state: data.state.toUpperCase(),
      zip: data.zip,
      county: data.county || null,
      propertyType: data.propertyType,
      condition: data.condition,
      bedrooms: data.bedrooms,
      bathrooms: data.bathrooms,
      squareFeet: data.squareFeet,
      zillowEstimate: data.zillowEstimate,
      askingPrice: data.askingPrice,
      status: "SUBMITTED",
      sourceChannel: "WHATSAPP",
      rawSourceText: rawSourceText || null,
      photos: {
        create: photoUrls.map((url, i) => ({
          url,
          category: CATEGORY_ORDER[i] === "MAIN" ? "MAIN" : "OTHER",
          sortOrder: i,
        })),
      },
    },
  });

  await prisma.whatsAppLead.update({
    where: { id },
    data: { status: "CONVERTED", propertyId: property.id },
  });

  after(() =>
    enrichProperty(property.id, { street: data.addressLine1, city: data.city, state: data.state.toUpperCase(), zip: data.zip })
  );

  after(async () => {
    const inputs = await notifyAdmins(prisma, {
      category: "ADMIN_ALERT",
      title: "WhatsApp lead converted to listing",
      body: `${data.addressLine1}, ${data.city}, ${data.state} is now in the review queue.`,
      link: `/admin/properties/${property.id}`,
    });
    await Promise.allSettled(inputs.map((input) => dispatchExternalChannels(input)));
  });

  return NextResponse.json({ ok: true, propertyId: property.id });
}
