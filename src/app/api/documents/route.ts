import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { documentCreateSchema } from "@/lib/validation";
import { notifyAdmins, dispatchExternalChannels } from "@/lib/notify";
import { generateSigningToken } from "@/lib/documents";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = documentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const data = parsed.data;

  if (data.propertyId) {
    const property = await prisma.property.findUnique({ where: { id: data.propertyId } });
    if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  // Resolve each signer to a platform account by email when one exists, so
  // they get the normal in-app + preference-aware notification instead of a
  // bare email.
  const emails = data.signers.map((s) => s.email);
  const matchedUsers = await prisma.user.findMany({ where: { email: { in: emails } } });
  const userByEmail = new Map(matchedUsers.map((u) => [u.email, u]));

  const document = await prisma.document.create({
    data: {
      type: data.type,
      title: data.title,
      content: data.content,
      propertyId: data.propertyId || null,
      createdById: session.userId,
      status: "DRAFT",
      signers: {
        create: data.signers.map((s) => ({
          name: s.name,
          email: s.email,
          phone: s.phone || null,
          role: s.role,
          userId: userByEmail.get(s.email)?.id ?? null,
          token: generateSigningToken(),
        })),
      },
    },
    include: { signers: true },
  });

  if (data.propertyId) {
    after(async () => {
      const inputs = await notifyAdmins(prisma, {
        category: "DOCUMENT",
        title: "New document drafted",
        body: `A ${data.type.replace(/_/g, " ").toLowerCase()} was drafted for review.`,
        link: `/admin/documents/${document.id}`,
      });
      await Promise.allSettled(inputs.map((input) => dispatchExternalChannels(input)));
    });
  }

  return NextResponse.json({ document });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const documents =
    session.role === "ADMIN"
      ? await prisma.document.findMany({
          include: { signers: true, property: { select: { addressLine1: true } }, createdBy: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        })
      : await prisma.document.findMany({
          where: {
            OR: [{ createdById: session.userId }, { signers: { some: { userId: session.userId } } }],
          },
          include: { signers: true, property: { select: { addressLine1: true } }, createdBy: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        });

  // Same rule as the detail route: a signer's raw token is their own private
  // link, only visible again to the document's creator/admin.
  const sanitized = documents.map((doc) => {
    const canManage = session.role === "ADMIN" || doc.createdById === session.userId;
    return { ...doc, signers: doc.signers.map((s) => (canManage ? s : { ...s, token: "" })) };
  });

  return NextResponse.json({ documents: sanitized });
}
