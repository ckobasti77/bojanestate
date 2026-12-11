import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  vInteraction,
  vLeadSource,
  vLeadStatus,
  vLocale,
  vTemperature,
  vTrackedField,
} from "./lib/constants";

/** A field value recorded in the timeline (old/new), kept small and printable. */
const vFieldValue = v.union(v.string(), v.number(), v.boolean(), v.array(v.string()), v.null());

export const vActivityData = v.union(
  v.object({
    type: v.literal("created"),
    source: vLeadSource,
    page: v.optional(v.string()),
    unitId: v.optional(v.string()),
  }),
  v.object({
    type: v.literal("status_changed"),
    from: vLeadStatus,
    to: vLeadStatus,
    lostReason: v.optional(v.string()),
  }),
  v.object({
    type: v.literal("field_changed"),
    field: vTrackedField,
    from: vFieldValue,
    to: vFieldValue,
  }),
  v.object({ type: v.literal("note_added"), noteId: v.id("notes"), excerpt: v.string() }),
  v.object({ type: v.literal("interaction_logged"), kind: vInteraction, summary: v.string() }),
  v.object({ type: v.literal("follow_up_set"), at: v.union(v.number(), v.null()) }),
  v.object({
    type: v.literal("duplicate_merged"),
    source: vLeadSource,
    matchedBy: v.union(v.literal("email"), v.literal("phone")),
    message: v.optional(v.string()),
    page: v.optional(v.string()),
    unitId: v.optional(v.string()),
  }),
);

export default defineSchema({
  /** Accounts. Convex Auth keeps the username (= admin email) in its own component. */
  users: defineTable({}),

  /** Admin allowlist. Accounts are created only through `admins:create` (CLI). */
  admins: defineTable({
    email: v.string(),
    name: v.string(),
    userId: v.id("users"),
    active: v.boolean(),
    mustChangePassword: v.boolean(),
    createdAt: v.number(),
    lastSignInAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_userId", ["userId"]),

  leads: defineTable({
    name: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    email: v.optional(v.string()),
    emailNorm: v.optional(v.string()),
    phone: v.optional(v.string()),
    phoneNorm: v.optional(v.string()),
    message: v.optional(v.string()),
    source: vLeadSource,
    sourceDetail: v.optional(v.string()),
    page: v.optional(v.string()),
    locale: vLocale,
    consentContact: v.boolean(),
    consentMarketing: v.boolean(),
    status: vLeadStatus,
    lostReason: v.optional(v.string()),
    temperature: v.optional(vTemperature),
    unitIds: v.array(v.string()),
    budgetMinEur: v.optional(v.number()),
    budgetMaxEur: v.optional(v.number()),
    tags: v.array(v.string()),
    assignedTo: v.optional(v.id("users")),
    nextFollowUpAt: v.optional(v.number()),
    submissionCount: v.number(),
    lastActivityAt: v.number(),
    updatedAt: v.number(),
    /** name + email + phone, for the search index. */
    searchText: v.string(),
  })
    .index("by_updated", ["updatedAt"])
    .index("by_status_updated", ["status", "updatedAt"])
    .index("by_source_updated", ["source", "updatedAt"])
    .index("by_emailNorm", ["emailNorm"])
    .index("by_phoneNorm", ["phoneNorm"])
    .index("by_nextFollowUp", ["nextFollowUpAt"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["status", "source", "temperature"],
    }),

  notes: defineTable({
    leadId: v.id("leads"),
    authorId: v.id("users"),
    body: v.string(),
    pinned: v.boolean(),
    editedAt: v.optional(v.number()),
  }).index("by_lead", ["leadId"]),

  activities: defineTable({
    leadId: v.id("leads"),
    /** Absent = the system / the website. */
    actorId: v.optional(v.id("users")),
    data: vActivityData,
  }).index("by_lead", ["leadId"]),
});
