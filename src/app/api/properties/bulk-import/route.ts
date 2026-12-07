import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import type { PropertyType, PropertyCondition } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { bulkPropertyRowSchema } from "@/lib/validation";
import { normalizePropertyType, normalizeCondition, parseOptionalNumber, parseBoolean } from "@/lib/investorImport";
import { enrichProperty } from "@/lib/batchdata";
import { notifyAdmins, dispatchExternalChannels } from "@/lib/notify";

type ImportRowResult = {
  row: number;
  address: string;
  status: "created" | "error";
  message: string;
  propertyId?: string;
};

const MAX_ROWS = 200;

export async function POST(req: NextRequest) {
  const session = await requireRole("SELLER");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const rowsInput: unknown[] | null = Array.isArray(body?.rows) ? body.rows : null;
  if (!rowsInput || rowsInput.length === 0) {
    return NextResponse.json({ error: "No rows provided" }, { status: 400 });
  }
  if (rowsInput.length > MAX_ROWS) {
    return NextResponse.json({ error: `Bulk upload is limited to ${MAX_ROWS} properties at a time` }, { status: 400 });
  }

  const results: ImportRowResult[] = new Array(rowsInput.length);
  const created: { id: string; addressLine1: string; city: string; state: string; zip: string }[] = [];

  for (let index = 0; index < rowsInput.length; index++) {
    const raw = rowsInput[index];
    const parsed = bulkPropertyRowSchema.safeParse(raw);
    if (!parsed.success) {
      const rawAddress = raw && typeof raw === "object" && "addressLine1" in raw ? (raw as { addressLine1?: unknown }).addressLine1 : undefined;
      results[index] = {
        row: index + 1,
        address: typeof rawAddress === "string" ? rawAddress : "",
        status: "error",
        message: parsed.error.issues[0]?.message ?? "Invalid row",
      };
      continue;
    }
    const data = parsed.data;
    const address = `${data.addressLine1}, ${data.city}, ${data.state}`;

    const propertyType = normalizePropertyType(data.propertyType);
    if (!propertyType) {
      results[index] = { row: index + 1, address, status: "error", message: `Unrecognized property type "${data.propertyType}"` };
      continue;
    }
    const condition = normalizeCondition(data.condition);
    if (!condition) {
      results[index] = { row: index + 1, address, status: "error", message: `Unrecognized condition "${data.condition}"` };
      continue;
    }

    const bedrooms = parseOptionalNumber(data.bedrooms);
    const bathrooms = parseOptionalNumber(data.bathrooms);
    const squareFeet = parseOptionalNumber(data.squareFeet);
    const zillowEstimate = parseOptionalNumber(data.zillowEstimate);

    if (bedrooms === undefined || bedrooms < 0 || bedrooms > 20) {
      results[index] = { row: index + 1, address, status: "error", message: "Bedrooms must be a number between 0 and 20" };
      continue;
    }
    if (bathrooms === undefined || bathrooms < 0 || bathrooms > 20) {
      results[index] = { row: index + 1, address, status: "error", message: "Bathrooms must be a number between 0 and 20" };
      continue;
    }
    if (squareFeet === undefined || squareFeet < 100 || squareFeet > 50000) {
      results[index] = { row: index + 1, address, status: "error", message: "Square feet must be a number between 100 and 50,000" };
      continue;
    }
    if (zillowEstimate === undefined || zillowEstimate < 1) {
      results[index] = { row: index + 1, address, status: "error", message: "Enter an estimated market value" };
      continue;
    }

    try {
      const property = await prisma.property.create({
        data: {
          sellerId: session.userId,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2 || null,
          city: data.city,
          state: data.state.toUpperCase(),
          zip: data.zip,
          county: data.county || null,
          propertyType: propertyType as PropertyType,
          condition: condition as PropertyCondition,
          bedrooms: Math.round(bedrooms),
          bathrooms,
          squareFeet: Math.round(squareFeet),
          yearBuilt: parseOptionalNumber(data.yearBuilt),
          lotSizeSqft: parseOptionalNumber(data.lotSizeSqft),
          stories: parseOptionalNumber(data.stories),
          garageSpaces: parseOptionalNumber(data.garageSpaces),
          hasPool: parseBoolean(data.hasPool),
          hasHoa: parseBoolean(data.hasHoa),
          hoaFeeMonthly: parseOptionalNumber(data.hoaFeeMonthly),
          zillowEstimate,
          occupancy: data.occupancy || null,
          reasonForSelling: data.reasonForSelling || null,
          timelineToSell: data.timelineToSell || null,
          askingPrice: parseOptionalNumber(data.askingPrice),
          status: "SUBMITTED",
        },
      });

      created.push({ id: property.id, addressLine1: property.addressLine1, city: property.city, state: property.state, zip: property.zip });
      results[index] = { row: index + 1, address, status: "created", message: "Property submitted for review", propertyId: property.id };
    } catch {
      results[index] = { row: index + 1, address, status: "error", message: "Failed to create property" };
    }
  }

  if (created.length > 0) {
    after(() =>
      Promise.allSettled(
        created.map((p) => enrichProperty(p.id, { street: p.addressLine1, city: p.city, state: p.state, zip: p.zip }))
      )
    );

    after(async () => {
      const inputs = await notifyAdmins(prisma, {
        category: "ADMIN_ALERT",
        title: `${created.length} properties submitted via bulk upload`,
        body: `${session.email} bulk-uploaded ${created.length} propert${created.length === 1 ? "y" : "ies"} that need${created.length === 1 ? "s" : ""} review.`,
        link: "/admin/dashboard",
      });
      await Promise.allSettled(inputs.map((input) => dispatchExternalChannels(input)));
    });
  }

  const summary = {
    created: results.filter((r) => r.status === "created").length,
    errors: results.filter((r) => r.status === "error").length,
  };

  return NextResponse.json({ summary, results });
}
