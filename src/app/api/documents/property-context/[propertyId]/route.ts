import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

/** Lightweight lookup used to prefill the document-creation form when launched from a property page. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  const { propertyId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: {
      id: true,
      addressLine1: true,
      city: true,
      state: true,
      zip: true,
      offerPrice: true,
      platformFeeAmount: true,
      winningBidAmount: true,
      sellerId: true,
      awardedInvestorId: true,
      seller: { select: { fullName: true, email: true, phone: true } },
      awardedInvestor: { select: { fullName: true, email: true, phone: true } },
    },
  });
  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const allowed = session.role === "ADMIN" || property.sellerId === session.userId || property.awardedInvestorId === session.userId;
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json({ property });
}
