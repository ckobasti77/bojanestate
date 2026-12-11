import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { vActivityData } from "../schema";
import type { Infer } from "convex/values";
import type { LeadLocale, LeadSource } from "./constants";
import { LIMITS } from "./constants";

export type ActivityData = Infer<typeof vActivityData>;

export function buildSearchText(l: { name: string; email?: string; phone?: string; phoneNorm?: string }): string {
  return [l.name, l.email, l.phone, l.phoneNorm].filter(Boolean).join(" ");
}

export async function logActivity(
  ctx: MutationCtx,
  leadId: Id<"leads">,
  data: ActivityData,
  actorId?: Id<"users">,
): Promise<void> {
  await ctx.db.insert("activities", { leadId, data, ...(actorId ? { actorId } : {}) });
}

/** Lead with the same normalized email, else the same normalized phone. */
export async function findDuplicate(
  ctx: MutationCtx,
  emailNorm: string | undefined,
  phoneNorm: string | undefined,
): Promise<{ lead: Doc<"leads">; matchedBy: "email" | "phone" } | null> {
  if (emailNorm) {
    const lead = await ctx.db
      .query("leads")
      .withIndex("by_emailNorm", (q) => q.eq("emailNorm", emailNorm))
      .first();
    if (lead) return { lead, matchedBy: "email" };
  }
  if (phoneNorm) {
    const lead = await ctx.db
      .query("leads")
      .withIndex("by_phoneNorm", (q) => q.eq("phoneNorm", phoneNorm))
      .first();
    if (lead) return { lead, matchedBy: "phone" };
  }
  return null;
}

export type LeadInput = {
  firstName?: string;
  lastName?: string;
  name: string;
  email?: string;
  emailNorm?: string;
  phone?: string;
  phoneNorm?: string;
  message?: string;
  source: LeadSource;
  sourceDetail?: string;
  page?: string;
  locale: LeadLocale;
  consentContact: boolean;
  consentMarketing: boolean;
  unitIds: string[];
};

/**
 * Create a lead, or — when one with the same email or phone exists — attach
 * this submission to it and log `duplicate_merged` instead of creating a copy.
 * `extra` carries admin-only fields for manual leads.
 */
export async function upsertLead(
  ctx: MutationCtx,
  input: LeadInput,
  opts: {
    actorId?: Id<"users">;
    extra?: Partial<
      Pick<
        Doc<"leads">,
        "temperature" | "budgetMinEur" | "budgetMaxEur" | "tags" | "assignedTo" | "nextFollowUpAt" | "status"
      >
    >;
  } = {},
): Promise<{ leadId: Id<"leads">; merged: boolean }> {
  const now = Date.now();
  const dup = await findDuplicate(ctx, input.emailNorm, input.phoneNorm);

  if (dup) {
    const { lead, matchedBy } = dup;
    const unitIds = [...new Set([...lead.unitIds, ...input.unitIds])].slice(0, LIMITS.units);
    const patch: Partial<Doc<"leads">> = {
      unitIds,
      consentMarketing: lead.consentMarketing || input.consentMarketing,
      consentContact: lead.consentContact || input.consentContact,
      submissionCount: lead.submissionCount + 1,
      lastActivityAt: now,
      updatedAt: now,
    };
    // Fill gaps only; never overwrite what sales already has.
    if (!lead.email && input.email) Object.assign(patch, { email: input.email, emailNorm: input.emailNorm });
    if (!lead.phone && input.phone) Object.assign(patch, { phone: input.phone, phoneNorm: input.phoneNorm });
    if (!lead.firstName && input.firstName) patch.firstName = input.firstName;
    if (!lead.lastName && input.lastName) patch.lastName = input.lastName;
    if (!lead.message && input.message) patch.message = input.message;
    patch.searchText = buildSearchText({
      name: lead.name,
      email: patch.email ?? lead.email,
      phone: patch.phone ?? lead.phone,
      phoneNorm: patch.phoneNorm ?? lead.phoneNorm,
    });
    await ctx.db.patch("leads", lead._id, patch);
    await logActivity(
      ctx,
      lead._id,
      {
        type: "duplicate_merged",
        source: input.source,
        matchedBy,
        ...(input.message ? { message: input.message } : {}),
        ...(input.page ? { page: input.page } : {}),
        ...(input.unitIds[0] ? { unitId: input.unitIds[0] } : {}),
      },
      opts.actorId,
    );
    return { leadId: lead._id, merged: true };
  }

  const leadId = await ctx.db.insert("leads", {
    ...input,
    status: "novo",
    tags: [],
    submissionCount: 1,
    lastActivityAt: now,
    updatedAt: now,
    searchText: buildSearchText(input),
    ...opts.extra,
  });
  await logActivity(
    ctx,
    leadId,
    {
      type: "created",
      source: input.source,
      ...(input.page ? { page: input.page } : {}),
      ...(input.unitIds[0] ? { unitId: input.unitIds[0] } : {}),
    },
    opts.actorId,
  );
  return { leadId, merged: false };
}
