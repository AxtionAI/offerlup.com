import crypto from "crypto";
import { prisma } from "./prisma";
import { createNotification, dispatchExternalChannels, type NotifyInput } from "./notify";
import { sendEmail } from "./email";
import { sendText } from "./sms";

/** An unguessable per-signer capability token — see the schema comment on DocumentSigner.token. */
export function generateSigningToken() {
  return crypto.randomBytes(24).toString("base64url");
}

function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? "https://offerlup.com";
}

/** Notifies every signer that a document is ready for them to review and sign. */
export async function notifyDocumentSent(
  documentTitle: string,
  signers: { userId: string | null; name: string; email: string; phone?: string | null; token: string }[]
) {
  await Promise.allSettled(
    signers.map(async (signer) => {
      const signLink = `/sign/${signer.token}`;
      if (signer.userId) {
        const input: NotifyInput = {
          userId: signer.userId,
          category: "DOCUMENT",
          title: "A document is ready for your signature",
          body: `"${documentTitle}" is ready for you to review and sign.`,
          link: signLink,
          whatsapp: { template: "offerlup_document", params: [documentTitle, "ready for your signature"] },
        };
        await createNotification(prisma, input);
        await dispatchExternalChannels(input);
      } else {
        await sendEmail(
          signer.email,
          "A document is ready for your signature",
          `<p>Hi ${signer.name},</p><p>"${documentTitle}" is ready for you to review and sign.</p><p><a href="${appUrl()}${signLink}">Review and sign →</a></p>`
        ).catch((err) => console.error(`[documents] email send failed for external signer ${signer.email}:`, err));
        if (signer.phone) {
          await sendText(signer.phone, `OfferLup: "${documentTitle}" is ready for your signature: ${appUrl()}${signLink}`).catch((err) =>
            console.error(`[documents] sms send failed for external signer ${signer.email}:`, err)
          );
        }
      }
    })
  );
}

/** Notifies every signer once the last required signature lands and the document is fully executed. */
export async function notifyDocumentCompleted(documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: { signers: true },
  });
  if (!document) return;

  await Promise.allSettled(
    document.signers.map(async (signer) => {
      const viewLink = `/sign/${signer.token}`;
      if (signer.userId) {
        const input: NotifyInput = {
          userId: signer.userId,
          category: "DOCUMENT",
          title: "Document fully signed",
          body: `All parties have signed "${document.title}".`,
          link: viewLink,
          whatsapp: { template: "offerlup_document", params: [document.title, "fully signed"] },
        };
        await createNotification(prisma, input);
        await dispatchExternalChannels(input);
      } else {
        await sendEmail(
          signer.email,
          "Document fully signed",
          `<p>All parties have signed "${document.title}".</p><p><a href="${appUrl()}${viewLink}">View the signed document →</a></p>`
        ).catch((err) => console.error(`[documents] completion email failed for ${signer.email}:`, err));
      }
    })
  );
}

/** Notifies every other signer that one party declined — the document stops moving forward. */
export async function notifyDocumentDeclined(documentId: string, declinerName: string, reason: string | null) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: { signers: true },
  });
  if (!document) return;

  await Promise.allSettled(
    document.signers
      .filter((s) => s.status !== "DECLINED")
      .map(async (signer) => {
        const body = `${declinerName} declined to sign "${document.title}"${reason ? `: "${reason}"` : "."} No further signatures are needed.`;
        if (signer.userId) {
          const input: NotifyInput = {
            userId: signer.userId,
            category: "DOCUMENT",
            title: "Document declined",
            body,
            link: `/sign/${signer.token}`,
          };
          await createNotification(prisma, input);
          await dispatchExternalChannels(input);
        } else {
          await sendEmail(signer.email, "Document declined", `<p>${body}</p>`).catch((err) =>
            console.error(`[documents] decline email failed for ${signer.email}:`, err)
          );
        }
      })
  );
}
