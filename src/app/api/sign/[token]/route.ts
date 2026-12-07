import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { signatureSubmitSchema } from "@/lib/validation";
import { notifyDocumentCompleted } from "@/lib/documents";

// Fields safe to show every signer about every OTHER signer on the same document —
// deliberately excludes email, phone, ipAddress, and userAgent.
const PUBLIC_SIGNER_FIELDS = {
  id: true,
  name: true,
  role: true,
  status: true,
  signedAt: true,
  signatureImage: true,
  declineReason: true,
} as const;

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const signer = await prisma.documentSigner.findUnique({
    where: { token },
    include: {
      document: {
        include: {
          signers: { select: PUBLIC_SIGNER_FIELDS },
          property: { select: { addressLine1: true, city: true, state: true } },
        },
      },
    },
  });
  if (!signer) return NextResponse.json({ error: "This signing link is invalid." }, { status: 404 });

  if (signer.status === "PENDING" && signer.document.status === "SENT") {
    await prisma.documentSigner.update({ where: { id: signer.id }, data: { status: "VIEWED", viewedAt: new Date() } });
    signer.status = "VIEWED";
  }

  return NextResponse.json({ signer: { ...signer, document: undefined }, document: signer.document });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await req.json();
  const parsed = signatureSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const data = parsed.data;

  const signer = await prisma.documentSigner.findUnique({ where: { token }, include: { document: { include: { signers: true } } } });
  if (!signer) return NextResponse.json({ error: "This signing link is invalid." }, { status: 404 });

  if (signer.document.status === "VOIDED" || signer.document.status === "DECLINED") {
    return NextResponse.json({ error: "This document is no longer available for signature." }, { status: 400 });
  }
  if (signer.status === "SIGNED") {
    return NextResponse.json({ error: "You've already signed this document." }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? null;
  const userAgent = req.headers.get("user-agent");

  await prisma.documentSigner.update({
    where: { id: signer.id },
    data: {
      status: "SIGNED",
      typedName: data.typedName,
      signatureImage: data.signatureImage,
      signedAt: new Date(),
      ipAddress: ip,
      userAgent,
    },
  });

  const remainingUnsigned = signer.document.signers.filter((s) => s.id !== signer.id && s.status !== "SIGNED");
  const allSigned = remainingUnsigned.length === 0;

  const updatedDocument = await prisma.document.update({
    where: { id: signer.documentId },
    data: allSigned ? { status: "COMPLETED", completedAt: new Date() } : { status: "PARTIALLY_SIGNED" },
  });

  if (allSigned) {
    after(() => notifyDocumentCompleted(updatedDocument.id));
  }

  return NextResponse.json({ ok: true, completed: allSigned });
}
