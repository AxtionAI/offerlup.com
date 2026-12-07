import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const leads = await prisma.whatsAppLead.findMany({
    where: { status: { in: ["NEW", "CONVERTED", "DISMISSED"] } },
    orderBy: { receivedAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ leads });
}
