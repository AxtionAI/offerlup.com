import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const lead = await prisma.whatsAppLead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ lead });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireRole("ADMIN");
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (body?.action !== "dismiss") {
    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  }

  const lead = await prisma.whatsAppLead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (lead.status !== "NEW") {
    return NextResponse.json({ error: "Only new leads can be dismissed" }, { status: 400 });
  }

  await prisma.whatsAppLead.update({
    where: { id },
    data: { status: "DISMISSED", dismissedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
