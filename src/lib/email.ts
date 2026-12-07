import { Resend } from "resend";

const FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? "OfferLup <onboarding@resend.dev>";

/**
 * Without a RESEND_API_KEY (e.g. local dev), log the email instead of
 * sending it so flows that depend on it are still fully testable without a
 * real provider configured.
 */
export async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[email:dev] "${subject}" to ${to}: ${html.replace(/<[^>]+>/g, " ").trim()}`);
    return;
  }

  const resend = new Resend(apiKey);
  await resend.emails.send({ from: FROM_EMAIL, to, subject, html });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await sendEmail(
    to,
    "Reset your OfferLup password",
    `
      <p>We got a request to reset your OfferLup password.</p>
      <p><a href="${resetUrl}">Click here to choose a new password</a>. This link expires in 1 hour.</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `
  );
}
