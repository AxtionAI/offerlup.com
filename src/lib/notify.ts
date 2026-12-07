import type { NotificationCategory, Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";
import { sendEmail } from "./email";
import { sendText } from "./sms";
import { sendWhatsAppTemplate, type WhatsAppTemplate } from "./whatsapp";

type Db = PrismaClient | Prisma.TransactionClient;

export interface NotifyInput {
  userId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  link?: string;
  /** Shorter text for SMS; defaults to `title — body` when omitted. */
  smsBody?: string;
  /** Omit to skip WhatsApp for this notification even if the user has it enabled. */
  whatsapp?: { template: WhatsAppTemplate; params: string[] };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Creates the in-app Notification row. Safe to call inside a `prisma.$transaction`. */
export async function createNotification(db: Db, input: NotifyInput) {
  return db.notification.create({
    data: {
      userId: input.userId,
      category: input.category,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    },
  });
}

/**
 * Sends email/SMS/WhatsApp per the recipient's channel preferences. Never
 * throws — each channel is logged and skipped independently on failure so
 * one bad send (or a missing provider key) can't take down the others.
 * Call this via `after()`, never inside a `$transaction` — it makes network
 * calls and must not hold a DB connection open.
 */
export async function dispatchExternalChannels(input: NotifyInput) {
  const user = await prisma.user.findUnique({ where: { id: input.userId } });
  if (!user) return;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://offerlup.com";
  const tasks: Promise<unknown>[] = [];

  if (user.notifyEmailEnabled) {
    const linkHtml = input.link ? `<p><a href="${appUrl}${input.link}">View details</a></p>` : "";
    tasks.push(
      sendEmail(user.email, input.title, `<p>${escapeHtml(input.body)}</p>${linkHtml}`).catch((err) =>
        console.error(`[notify] email send failed for user ${user.id}:`, err)
      )
    );
  }

  if (user.notifySmsEnabled && user.phone) {
    tasks.push(
      sendText(user.phone, input.smsBody ?? `OfferLup: ${input.title} — ${input.body}`).catch((err) =>
        console.error(`[notify] sms send failed for user ${user.id}:`, err)
      )
    );
  }

  if (user.notifyWhatsappEnabled && input.whatsapp) {
    const phone = user.whatsappPhone ?? user.phone;
    if (phone) {
      tasks.push(
        sendWhatsAppTemplate(phone, input.whatsapp.template, input.whatsapp.params).catch((err) =>
          console.error(`[notify] whatsapp send failed for user ${user.id}:`, err)
        )
      );
    }
  }

  await Promise.allSettled(tasks);
}

/** For call sites with no transaction: creates the row and dispatches channels immediately. */
export async function notifyNow(input: NotifyInput) {
  await createNotification(prisma, input);
  await dispatchExternalChannels(input);
}

/** Fans the same notification out to every admin. Returns the inputs so the caller can schedule dispatch (e.g. via `after()`). */
export async function notifyAdmins(db: Db, input: Omit<NotifyInput, "userId">): Promise<NotifyInput[]> {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  const inputs = admins.map((a) => ({ ...input, userId: a.id }));
  await Promise.all(inputs.map((i) => createNotification(db, i)));
  return inputs;
}
