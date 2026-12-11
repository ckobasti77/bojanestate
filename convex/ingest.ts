import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { LIMITS } from "./lib/constants";
import { upsertLead } from "./lib/leads";
import { cleanLine, cleanText, isValidEmail, normalizeEmail, normalizePhone } from "./lib/normalize";
import { rateLimiter } from "./lib/rateLimits";
import { isKnownUnitId } from "./lib/units";

/**
 * The website lead, as /api/contact forwards it (already mapped from the two
 * form shapes). Every field is re-validated here: this is the trust boundary.
 * Only POST /leads/ingest (convex/http.ts, secret-gated) calls this.
 */
export const submitWebsiteLead = internalMutation({
  args: {
    type: v.union(v.literal("contact"), v.literal("enquire")),
    firstName: v.string(),
    lastName: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    message: v.optional(v.string()),
    consentContact: v.boolean(),
    consentMarketing: v.boolean(),
    locale: v.union(v.literal("sr"), v.literal("en")),
    page: v.optional(v.string()),
    unitId: v.optional(v.string()),
    /** SHA-256 of the client IP, hex (computed in the HTTP action). */
    ipHash: v.string(),
  },
  returns: v.union(
    v.object({ ok: v.literal(true), merged: v.boolean() }),
    v.object({ ok: v.literal(false), error: v.literal("invalid"), field: v.string() }),
    v.object({ ok: v.literal(false), error: v.literal("rate_limited"), retryAfterMs: v.number() }),
  ),
  handler: async (ctx, a) => {
    const invalid = (field: string) => ({ ok: false as const, error: "invalid" as const, field });

    const firstName = cleanLine(a.firstName);
    const lastName = cleanLine(a.lastName);
    if (!firstName || firstName.length > LIMITS.name) return invalid("firstName");
    if (!lastName || lastName.length > LIMITS.name) return invalid("lastName");

    const email = cleanLine(a.email);
    const emailNorm = normalizeEmail(email);
    if (!isValidEmail(emailNorm)) return invalid("email");

    const phoneRaw = a.phone ? cleanLine(a.phone) : "";
    let phoneNorm: string | undefined;
    if (phoneRaw) {
      if (phoneRaw.length > LIMITS.phone || !/^\+?[\d\s()./-]+$/.test(phoneRaw)) return invalid("phone");
      phoneNorm = normalizePhone(phoneRaw) ?? undefined;
      if (!phoneNorm) return invalid("phone");
    } else if (a.type === "contact") {
      return invalid("phone");
    }

    const message = a.message ? cleanText(a.message) : "";
    if (message.length > LIMITS.message) return invalid("message");
    if (a.type === "contact" && !message) return invalid("message");

    if (!a.consentContact) return invalid("consentContact");

    const page =
      a.page && a.page.startsWith("/") && !a.page.startsWith("//") && a.page.length <= LIMITS.page
        ? a.page
        : undefined;
    if (a.unitId !== undefined && !isKnownUnitId(a.unitId)) return invalid("unitId");

    // Rate limits: per IP, per contact, global. Not thrown, so the consumed
    // tokens stay consumed and the caller gets a 429.
    for (const [name, key] of [
      ["leadPerIp", a.ipHash],
      ["leadPerContact", emailNorm],
      ["leadGlobal", undefined],
    ] as const) {
      const status = await rateLimiter.limit(ctx, name, key ? { key } : {});
      if (!status.ok) return { ok: false as const, error: "rate_limited" as const, retryAfterMs: status.retryAfter };
    }
    if (phoneNorm) {
      const status = await rateLimiter.limit(ctx, "leadPerContact", { key: `tel:${phoneNorm}` });
      if (!status.ok) return { ok: false as const, error: "rate_limited" as const, retryAfterMs: status.retryAfter };
    }

    const { merged } = await upsertLead(ctx, {
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
      email,
      emailNorm,
      ...(phoneRaw ? { phone: phoneRaw, phoneNorm } : {}),
      ...(message ? { message } : {}),
      source: a.type === "contact" ? "website_contact" : "website_enquiry",
      ...(page ? { page } : {}),
      locale: a.locale,
      consentContact: true,
      consentMarketing: a.consentMarketing,
      unitIds: a.unitId ? [a.unitId] : [],
    });
    return { ok: true as const, merged };
  },
});
