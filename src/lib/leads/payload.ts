/**
 * Website form payloads (POST /api/contact) and their mapping to the Convex
 * lead-ingest shape. The browser shapes stay what the forms always sent; the
 * Convex mutation (convex/ingest.ts) re-validates everything.
 */

export type ContactFormPayload = {
  type: "contact";
  customerFirstName: string;
  customerLastName: string;
  customerPrimaryEmail: string;
  customerPhone: string;
  content: string;
  contactConsent: boolean;
  marketingConsent: boolean;
  locale: "sr" | "en";
  page?: string;
  /** Honeypot: hidden from people, filled by bots. */
  website?: string;
};

export type EnquireFormPayload = {
  type: "enquire";
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  /** "I'm interested in this apartment" — sends `unitId` when checked. */
  note: boolean;
  unitId?: string;
  consent: boolean;
  locale: "sr" | "en";
  page?: string;
  website?: string;
};

export type IngestLead = {
  type: "contact" | "enquire";
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  message?: string;
  consentContact: boolean;
  consentMarketing: boolean;
  locale: "sr" | "en";
  page?: string;
  unitId?: string;
};

const str = (x: unknown, max = 5000): string => (typeof x === "string" ? x.slice(0, max) : "");
const bool = (x: unknown): boolean => x === true;
const locale = (x: unknown): "sr" | "en" => (x === "en" ? "en" : "sr");
const opt = (s: string): string | undefined => (s.trim() ? s : undefined);

/** Map either form's body to the ingest shape, or null for an unknown type. */
export function toIngestLead(body: Record<string, unknown>): { lead: IngestLead; website: string } | null {
  const website = str(body.website, 200);
  const page = opt(str(body.page, 300));
  if (body.type === "contact") {
    return {
      website,
      lead: {
        type: "contact",
        firstName: str(body.customerFirstName, 200),
        lastName: str(body.customerLastName, 200),
        email: str(body.customerPrimaryEmail, 300),
        phone: opt(str(body.customerPhone, 64)),
        message: opt(str(body.content, 5000)),
        consentContact: bool(body.contactConsent),
        consentMarketing: bool(body.marketingConsent),
        locale: locale(body.locale),
        ...(page ? { page } : {}),
      },
    };
  }
  if (body.type === "enquire") {
    const unitId = bool(body.note) ? opt(str(body.unitId, 40)) : undefined;
    return {
      website,
      lead: {
        type: "enquire",
        firstName: str(body.firstName, 200),
        lastName: str(body.lastName, 200),
        email: str(body.email, 300),
        phone: opt(str(body.phone, 64)),
        consentContact: bool(body.consent),
        consentMarketing: false,
        locale: locale(body.locale),
        ...(page ? { page } : {}),
        ...(unitId ? { unitId } : {}),
      },
    };
  }
  return null;
}
