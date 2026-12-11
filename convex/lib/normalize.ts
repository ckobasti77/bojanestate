/** Shared, dependency-free normalization for lead and admin data. */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_RE.test(email);
}

/**
 * Digits only, Serbian numbers in international form: "064 123 4567" and
 * "+381 64 123 4567" and "00381641234567" all become "381641234567".
 * Returns null when the number has fewer than 6 or more than 15 digits.
 */
export function normalizePhone(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `381${digits.slice(1)}`;
  if (digits.length < 6 || digits.length > 15) return null;
  return digits;
}

/** Trim, collapse inner whitespace, strip control characters. */
export function cleanText(s: string): string {
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export function cleanLine(s: string): string {
  return cleanText(s).replace(/\s+/g, " ");
}
