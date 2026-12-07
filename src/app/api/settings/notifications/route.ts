import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { notificationPreferencesSchema } from "@/lib/validation";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      email: true,
      phone: true,
      notifyEmailEnabled: true,
      notifySmsEnabled: true,
      notifyWhatsappEnabled: true,
      whatsappPhone: true,
    },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ preferences: user });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = notificationPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { notifyEmailEnabled, notifySmsEnabled, notifyWhatsappEnabled, whatsappPhone } = parsed.data;

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: {
      notifyEmailEnabled,
      notifySmsEnabled,
      notifyWhatsappEnabled,
      whatsappPhone: whatsappPhone ? whatsappPhone : null,
    },
    select: {
      email: true,
      phone: true,
      notifyEmailEnabled: true,
      notifySmsEnabled: true,
      notifyWhatsappEnabled: true,
      whatsappPhone: true,
    },
  });

  return NextResponse.json({ preferences: user });
}
