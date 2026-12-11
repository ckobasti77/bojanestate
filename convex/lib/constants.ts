import { v, type Infer } from "convex/values";

/**
 * Lead sources. Add a literal here (e.g. "instagram", "facebook", "tiktok",
 * "portal") to accept a new channel; existing documents stay valid.
 */
export const LEAD_SOURCES = ["website_contact", "website_enquiry", "manual"] as const;
export const vLeadSource = v.union(
  v.literal("website_contact"),
  v.literal("website_enquiry"),
  v.literal("manual"),
);
export type LeadSource = Infer<typeof vLeadSource>;

/** Sales pipeline, in funnel order. */
export const LEAD_STATUSES = [
  "novo",
  "kontaktiran",
  "zainteresovan",
  "zakazan_obilazak",
  "ponuda",
  "rezervisano",
  "prodato",
  "izgubljen",
] as const;
export const vLeadStatus = v.union(
  v.literal("novo"),
  v.literal("kontaktiran"),
  v.literal("zainteresovan"),
  v.literal("zakazan_obilazak"),
  v.literal("ponuda"),
  v.literal("rezervisano"),
  v.literal("prodato"),
  v.literal("izgubljen"),
);
export type LeadStatus = Infer<typeof vLeadStatus>;

export const LEAD_TEMPERATURES = ["hladan", "mlak", "vruc"] as const;
export const vTemperature = v.union(v.literal("hladan"), v.literal("mlak"), v.literal("vruc"));
export type Temperature = Infer<typeof vTemperature>;

export const vLocale = v.union(v.literal("sr"), v.literal("en"));
export type LeadLocale = Infer<typeof vLocale>;

export const INTERACTION_TYPES = ["call", "email", "meeting"] as const;
export const vInteraction = v.union(v.literal("call"), v.literal("email"), v.literal("meeting"));
export type Interaction = Infer<typeof vInteraction>;

/** Fields whose changes are logged as `field_changed`. */
export const vTrackedField = v.union(
  v.literal("name"),
  v.literal("email"),
  v.literal("phone"),
  v.literal("message"),
  v.literal("temperature"),
  v.literal("assignedTo"),
  v.literal("budget"),
  v.literal("unitIds"),
  v.literal("tags"),
  v.literal("sourceDetail"),
  v.literal("consentMarketing"),
);
export type TrackedField = Infer<typeof vTrackedField>;

export const LIMITS = {
  name: 120,
  email: 254,
  phone: 32,
  message: 4000,
  note: 8000,
  sourceDetail: 200,
  page: 300,
  tag: 40,
  tags: 20,
  units: 30,
  lostReason: 500,
  interactionSummary: 2000,
} as const;
