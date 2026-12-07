import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSessionCookie } from "@/lib/auth";
import { investorSignupSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = investorSignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { fullName, email, phone, companyNames, password } = parsed.data;
  const companies = (companyNames ?? []).map((c) => c.trim()).filter(Boolean);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  let user;
  try {
    user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        companyName: companies[0] ?? null,
        companyNames: JSON.stringify(companies),
        passwordHash,
        role: "INVESTOR",
      },
    });
  } catch (err) {
    // Two concurrent signups with the same new email can both pass the
    // findUnique check above before either insert lands. Unlike the seller
    // submission flow, this is a real signup — report the conflict rather
    // than silently logging the loser into the winner's account.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
    }
    throw err;
  }

  await createSessionCookie({ userId: user.id, role: user.role, email: user.email });

  return NextResponse.json({ ok: true, userId: user.id });
}
