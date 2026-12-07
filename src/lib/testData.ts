// Reserved/placeholder domains (RFC 2606) plus common "test-" prefixes used by this app's
// own seed script and ad-hoc QA accounts — not a guarantee, just a visual hint for admins
// so obvious seed/demo rows don't have to be hunted down by hand every time.
const TEST_EMAIL_DOMAINS = new Set(["example.com", "example.org", "example.net", "test.com"]);

export function isLikelyTestAccount(email: string): boolean {
  const [localPart, domain] = email.toLowerCase().split("@");
  if (domain && TEST_EMAIL_DOMAINS.has(domain)) return true;
  return /^(test|qa)[-._]/.test(localPart ?? "") || localPart === "test" || localPart === "qa";
}
