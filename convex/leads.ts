import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { stream } from "convex-helpers/server/stream";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import schema from "./schema";
import { adminMutation, adminQuery } from "./lib/auth";
import {
  LEAD_STATUSES,
  LIMITS,
  vInteraction,
  vLeadSource,
  vLeadStatus,
  vLocale,
  vTemperature,
  type LeadStatus,
  type TrackedField,
} from "./lib/constants";
import { buildSearchText, logActivity, upsertLead } from "./lib/leads";
import { cleanLine, cleanText, isValidEmail, normalizeEmail, normalizePhone } from "./lib/normalize";
import { isKnownUnitId } from "./lib/units";

/* ── Filters shared by list / board / export ─────────────────────────── */

export const vLeadFilters = {
  status: v.optional(vLeadStatus),
  source: v.optional(vLeadSource),
  temperature: v.optional(vTemperature),
  unitId: v.optional(v.string()),
  /** Created at or after (ms). */
  from: v.optional(v.number()),
  /** Created before (ms). */
  to: v.optional(v.number()),
  search: v.optional(v.string()),
};
const vSort = v.optional(v.union(v.literal("updated"), v.literal("created"), v.literal("followUp")));
const vOrder = v.optional(v.union(v.literal("asc"), v.literal("desc")));

type Filters = {
  status?: LeadStatus;
  source?: Doc<"leads">["source"];
  temperature?: Doc<"leads">["temperature"];
  unitId?: string;
  from?: number;
  to?: number;
  search?: string;
};
type Sort = "updated" | "created" | "followUp";

function matches(l: Doc<"leads">, f: Filters): boolean {
  if (f.status && l.status !== f.status) return false;
  if (f.source && l.source !== f.source) return false;
  if (f.temperature && l.temperature !== f.temperature) return false;
  if (f.unitId && !l.unitIds.includes(f.unitId)) return false;
  if (f.from !== undefined && l._creationTime < f.from) return false;
  if (f.to !== undefined && l._creationTime >= f.to) return false;
  return true;
}

/** An ordered stream of leads, narrowed by the best index for the filters and sort. */
function leadStream(ctx: QueryCtx, f: Filters, sort: Sort, order: "asc" | "desc") {
  const s = stream(ctx.db, schema).query("leads");
  if (sort === "created") {
    return s
      .withIndex("by_creation_time", (q) => {
        const lo = f.from !== undefined ? q.gte("_creationTime", f.from) : q;
        return f.to !== undefined ? lo.lt("_creationTime", f.to) : lo;
      })
      .order(order);
  }
  if (sort === "followUp") {
    // Only leads that have a follow-up date (undefined sorts before numbers).
    return s.withIndex("by_nextFollowUp", (q) => q.gte("nextFollowUpAt", 0)).order(order);
  }
  if (f.status) {
    const status = f.status;
    return s.withIndex("by_status_updated", (q) => q.eq("status", status)).order(order);
  }
  if (f.source) {
    const source = f.source;
    return s.withIndex("by_source_updated", (q) => q.eq("source", source)).order(order);
  }
  return s.withIndex("by_updated").order(order);
}

/** Text search: relevance order, at most `limit` hits, then the other filters. */
async function searchLeads(ctx: QueryCtx, f: Filters, limit: number): Promise<Doc<"leads">[]> {
  const term = cleanLine(f.search ?? "").slice(0, 100);
  const hits = await ctx.db
    .query("leads")
    .withSearchIndex("search_text", (q) => {
      let s = q.search("searchText", term);
      if (f.status) s = s.eq("status", f.status);
      if (f.source) s = s.eq("source", f.source);
      if (f.temperature) s = s.eq("temperature", f.temperature);
      return s;
    })
    .take(limit);
  return hits.filter((l) => matches(l, f));
}

/* ── Queries ─────────────────────────────────────────────────────────── */

/** Leads table: filters, sort, cursor pagination. With `search`, one relevance-ordered page. */
export const list = adminQuery({
  args: { ...vLeadFilters, sort: vSort, order: vOrder, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts, sort, order, ...f }) => {
    if (f.search && f.search.trim()) {
      const page = await searchLeads(ctx, f, 100);
      return { page, isDone: true, continueCursor: "" };
    }
    const s = sort ?? "updated";
    const o = order ?? (s === "followUp" ? "asc" : "desc");
    return await leadStream(ctx, f, s, o)
      .filterWith(async (l) => matches(l, f))
      .paginate({ ...paginationOpts, maximumRowsRead: 2000 });
  },
});

/** Kanban: up to `perColumn` most recently updated leads per status. */
export const board = adminQuery({
  args: {
    source: v.optional(vLeadSource),
    temperature: v.optional(vTemperature),
    unitId: v.optional(v.string()),
    search: v.optional(v.string()),
    perColumn: v.optional(v.number()),
  },
  handler: async (ctx, f) => {
    const per = Math.min(Math.max(f.perColumn ?? 50, 1), 200);
    const term = f.search?.trim().toLowerCase();
    const columns: Record<LeadStatus, Doc<"leads">[]> = Object.fromEntries(
      LEAD_STATUSES.map((s) => [s, []]),
    ) as unknown as Record<LeadStatus, Doc<"leads">[]>;
    const counts: Record<LeadStatus, number> = Object.fromEntries(
      LEAD_STATUSES.map((s) => [s, 0]),
    ) as Record<LeadStatus, number>;
    for (const status of LEAD_STATUSES) {
      let read = 0;
      for await (const l of ctx.db
        .query("leads")
        .withIndex("by_status_updated", (q) => q.eq("status", status))
        .order("desc")) {
        if (++read > 1000) break;
        if (!matches(l, { ...f, search: undefined })) continue;
        if (term && !l.searchText.toLowerCase().includes(term)) continue;
        counts[status]++;
        if (columns[status].length < per) columns[status].push(l);
      }
    }
    return { columns, counts };
  },
});

/** Rows for CSV export: the same filters as the table, at most 5000. */
export const exportRows = adminQuery({
  args: { ...vLeadFilters, sort: vSort, order: vOrder },
  handler: async (ctx, { sort, order, ...f }) => {
    const leads =
      f.search && f.search.trim()
        ? await searchLeads(ctx, f, 1024)
        : await leadStream(ctx, f, sort ?? "updated", order ?? "desc")
            .filterWith(async (l) => matches(l, f))
            .take(5000);
    const admins = await ctx.db.query("admins").collect();
    const names = new Map(admins.map((a) => [a.userId, a.name]));
    return leads.map((l) => ({ ...l, assignedName: l.assignedTo ? (names.get(l.assignedTo) ?? null) : null }));
  },
});

export const get = adminQuery({
  args: { id: v.id("leads") },
  handler: async (ctx, { id }) => await ctx.db.get("leads", id),
});

/* ── Validation helpers for admin input ──────────────────────────────── */

function checkName(name: string): string {
  const n = cleanLine(name);
  if (!n || n.length > LIMITS.name) throw new ConvexError({ code: "INVALID", field: "name" });
  return n;
}
function checkEmail(email: string): { email: string; emailNorm: string } {
  const e = cleanLine(email);
  const norm = normalizeEmail(e);
  if (!isValidEmail(norm)) throw new ConvexError({ code: "INVALID", field: "email" });
  return { email: e, emailNorm: norm };
}
function checkPhone(phone: string): { phone: string; phoneNorm: string } {
  const p = cleanLine(phone);
  const norm = p.length <= LIMITS.phone ? normalizePhone(p) : null;
  if (!norm) throw new ConvexError({ code: "INVALID", field: "phone" });
  return { phone: p, phoneNorm: norm };
}
function checkUnits(ids: string[]): string[] {
  const out = [...new Set(ids)];
  if (out.length > LIMITS.units || out.some((id) => !isKnownUnitId(id))) {
    throw new ConvexError({ code: "INVALID", field: "unitIds" });
  }
  return out;
}
function checkTags(tags: string[]): string[] {
  const out = [...new Set(tags.map(cleanLine).filter(Boolean))];
  if (out.length > LIMITS.tags || out.some((t) => t.length > LIMITS.tag)) {
    throw new ConvexError({ code: "INVALID", field: "tags" });
  }
  return out;
}
function checkBudget(n: number | null | undefined, field: string): number | undefined {
  if (n === null || n === undefined) return undefined;
  if (!Number.isFinite(n) || n < 0 || n > 100_000_000) throw new ConvexError({ code: "INVALID", field });
  return Math.round(n);
}
function checkOptionalText(s: string | null | undefined, max: number, field: string): string | undefined {
  if (s === null || s === undefined) return undefined;
  const t = cleanText(s);
  if (t.length > max) throw new ConvexError({ code: "INVALID", field });
  return t || undefined;
}
async function checkAssignee(ctx: QueryCtx, userId: Id<"users"> | null | undefined) {
  if (!userId) return undefined;
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (!admin || !admin.active) throw new ConvexError({ code: "INVALID", field: "assignedTo" });
  return userId;
}
async function mustGetLead(ctx: QueryCtx, id: Id<"leads">): Promise<Doc<"leads">> {
  const lead = await ctx.db.get("leads", id);
  if (!lead) throw new ConvexError({ code: "NOT_FOUND" });
  return lead;
}

/* ── Mutations ───────────────────────────────────────────────────────── */

/** "Novi lid": manual entry (phone call, walk-in). Dedupes like the website. */
export const create = adminMutation({
  args: {
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    message: v.optional(v.string()),
    sourceDetail: v.optional(v.string()),
    locale: v.optional(vLocale),
    consentMarketing: v.optional(v.boolean()),
    status: v.optional(vLeadStatus),
    temperature: v.optional(vTemperature),
    unitIds: v.optional(v.array(v.string())),
    budgetMinEur: v.optional(v.number()),
    budgetMaxEur: v.optional(v.number()),
    tags: v.optional(v.array(v.string())),
    assignedTo: v.optional(v.id("users")),
    nextFollowUpAt: v.optional(v.number()),
  },
  returns: v.object({ leadId: v.id("leads"), merged: v.boolean() }),
  handler: async (ctx, a) => {
    const name = checkName(a.name);
    const email = a.email?.trim() ? checkEmail(a.email) : undefined;
    const phone = a.phone?.trim() ? checkPhone(a.phone) : undefined;
    if (!email && !phone) throw new ConvexError({ code: "INVALID", field: "contact" });
    const budgetMinEur = checkBudget(a.budgetMinEur, "budgetMinEur");
    const budgetMaxEur = checkBudget(a.budgetMaxEur, "budgetMaxEur");
    if (budgetMinEur !== undefined && budgetMaxEur !== undefined && budgetMinEur > budgetMaxEur) {
      throw new ConvexError({ code: "INVALID", field: "budget" });
    }
    const status = a.status && a.status !== "izgubljen" ? a.status : undefined;
    return await upsertLead(
      ctx,
      {
        name,
        ...email,
        ...phone,
        ...(checkOptionalText(a.message, LIMITS.message, "message") ? { message: cleanText(a.message!) } : {}),
        source: "manual",
        ...(checkOptionalText(a.sourceDetail, LIMITS.sourceDetail, "sourceDetail")
          ? { sourceDetail: cleanLine(a.sourceDetail!) }
          : {}),
        locale: a.locale ?? "sr",
        consentContact: true,
        consentMarketing: a.consentMarketing ?? false,
        unitIds: checkUnits(a.unitIds ?? []),
      },
      {
        actorId: ctx.userId,
        extra: {
          ...(status ? { status } : {}),
          ...(a.temperature ? { temperature: a.temperature } : {}),
          ...(budgetMinEur !== undefined ? { budgetMinEur } : {}),
          ...(budgetMaxEur !== undefined ? { budgetMaxEur } : {}),
          tags: checkTags(a.tags ?? []),
          ...((await checkAssignee(ctx, a.assignedTo)) ? { assignedTo: a.assignedTo } : {}),
          ...(a.nextFollowUpAt ? { nextFollowUpAt: a.nextFollowUpAt } : {}),
        },
      },
    );
  },
});

/**
 * Edit lead fields. Each argument is optional; `null` clears a clearable
 * field. Every actual change is logged as `field_changed`.
 */
export const update = adminMutation({
  args: {
    id: v.id("leads"),
    name: v.optional(v.string()),
    email: v.optional(v.union(v.string(), v.null())),
    phone: v.optional(v.union(v.string(), v.null())),
    message: v.optional(v.union(v.string(), v.null())),
    sourceDetail: v.optional(v.union(v.string(), v.null())),
    temperature: v.optional(v.union(vTemperature, v.null())),
    assignedTo: v.optional(v.union(v.id("users"), v.null())),
    budgetMinEur: v.optional(v.union(v.number(), v.null())),
    budgetMaxEur: v.optional(v.union(v.number(), v.null())),
    unitIds: v.optional(v.array(v.string())),
    tags: v.optional(v.array(v.string())),
    consentMarketing: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, { id, ...a }) => {
    const lead = await mustGetLead(ctx, id);
    const patch: Partial<Doc<"leads">> = {};
    const changes: { field: TrackedField; from: unknown; to: unknown }[] = [];
    const set = <K extends keyof Doc<"leads">>(field: TrackedField, key: K, value: Doc<"leads">[K]) => {
      const before = lead[key];
      if (JSON.stringify(before ?? null) === JSON.stringify(value ?? null)) return;
      patch[key] = value;
      changes.push({ field, from: before ?? null, to: value ?? null });
    };

    if (a.name !== undefined) set("name", "name", checkName(a.name));
    if (a.email !== undefined) {
      const e = a.email && a.email.trim() ? checkEmail(a.email) : undefined;
      set("email", "email", e?.email);
      if ("email" in patch) patch.emailNorm = e?.emailNorm;
    }
    if (a.phone !== undefined) {
      const p = a.phone && a.phone.trim() ? checkPhone(a.phone) : undefined;
      set("phone", "phone", p?.phone);
      if ("phone" in patch) patch.phoneNorm = p?.phoneNorm;
    }
    if (a.message !== undefined) set("message", "message", checkOptionalText(a.message, LIMITS.message, "message"));
    if (a.sourceDetail !== undefined) {
      set("sourceDetail", "sourceDetail", checkOptionalText(a.sourceDetail, LIMITS.sourceDetail, "sourceDetail"));
    }
    if (a.temperature !== undefined) set("temperature", "temperature", a.temperature ?? undefined);
    if (a.assignedTo !== undefined) set("assignedTo", "assignedTo", await checkAssignee(ctx, a.assignedTo));
    if (a.budgetMinEur !== undefined || a.budgetMaxEur !== undefined) {
      const min = a.budgetMinEur !== undefined ? checkBudget(a.budgetMinEur, "budgetMinEur") : lead.budgetMinEur;
      const max = a.budgetMaxEur !== undefined ? checkBudget(a.budgetMaxEur, "budgetMaxEur") : lead.budgetMaxEur;
      if (min !== undefined && max !== undefined && min > max) throw new ConvexError({ code: "INVALID", field: "budget" });
      const before = [lead.budgetMinEur ?? null, lead.budgetMaxEur ?? null];
      const after = [min ?? null, max ?? null];
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        patch.budgetMinEur = min;
        patch.budgetMaxEur = max;
        changes.push({ field: "budget", from: budgetLabel(before), to: budgetLabel(after) });
      }
    }
    if (a.unitIds !== undefined) set("unitIds", "unitIds", checkUnits(a.unitIds));
    if (a.tags !== undefined) set("tags", "tags", checkTags(a.tags));
    if (a.consentMarketing !== undefined) set("consentMarketing", "consentMarketing", a.consentMarketing);

    if (changes.length === 0) return null;
    const now = Date.now();
    const next = { ...lead, ...patch };
    await ctx.db.patch("leads", id, {
      ...patch,
      updatedAt: now,
      lastActivityAt: now,
      searchText: buildSearchText(next),
    });
    for (const c of changes) {
      await logActivity(
        ctx,
        id,
        { type: "field_changed", field: c.field, from: toFieldValue(c.from), to: toFieldValue(c.to) },
        ctx.userId,
      );
    }
    return null;
  },
});

function budgetLabel([min, max]: (number | null)[]): string | null {
  if (min === null && max === null) return null;
  return `${min ?? "…"}–${max ?? "…"} EUR`;
}
function toFieldValue(x: unknown): string | number | boolean | string[] | null {
  if (x === null || x === undefined) return null;
  if (typeof x === "string" || typeof x === "number" || typeof x === "boolean") {
    return typeof x === "string" ? x.slice(0, 500) : x;
  }
  if (Array.isArray(x)) return x.map(String);
  return String(x);
}

/** Move a lead through the pipeline. `izgubljen` requires a reason. */
export const setStatus = adminMutation({
  args: { id: v.id("leads"), status: vLeadStatus, lostReason: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { id, status, lostReason }) => {
    const lead = await mustGetLead(ctx, id);
    const reason = status === "izgubljen" ? cleanText(lostReason ?? "") : "";
    if (status === "izgubljen" && (!reason || reason.length > LIMITS.lostReason)) {
      throw new ConvexError({ code: "INVALID", field: "lostReason" });
    }
    if (lead.status === status && (status !== "izgubljen" || lead.lostReason === reason)) return null;
    const now = Date.now();
    await ctx.db.patch("leads", id, {
      status,
      lostReason: status === "izgubljen" ? reason : undefined,
      updatedAt: now,
      lastActivityAt: now,
    });
    await logActivity(
      ctx,
      id,
      { type: "status_changed", from: lead.status, to: status, ...(reason ? { lostReason: reason } : {}) },
      ctx.userId,
    );
    return null;
  },
});

/** Set or clear (null) the next follow-up. */
export const setFollowUp = adminMutation({
  args: { id: v.id("leads"), at: v.union(v.number(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { id, at }) => {
    const lead = await mustGetLead(ctx, id);
    if (at !== null && (!Number.isFinite(at) || at < 0)) throw new ConvexError({ code: "INVALID", field: "at" });
    if ((lead.nextFollowUpAt ?? null) === at) return null;
    const now = Date.now();
    await ctx.db.patch("leads", id, { nextFollowUpAt: at ?? undefined, updatedAt: now, lastActivityAt: now });
    await logActivity(ctx, id, { type: "follow_up_set", at }, ctx.userId);
    return null;
  },
});

/**
 * Log a call / email / meeting. A first contact moves a `novo` lead to
 * `kontaktiran` (logged as a status change).
 */
export const logInteraction = adminMutation({
  args: { id: v.id("leads"), kind: vInteraction, summary: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, kind, summary }) => {
    const lead = await mustGetLead(ctx, id);
    const text = cleanText(summary);
    if (text.length > LIMITS.interactionSummary) throw new ConvexError({ code: "INVALID", field: "summary" });
    const now = Date.now();
    await logActivity(ctx, id, { type: "interaction_logged", kind, summary: text }, ctx.userId);
    if (lead.status === "novo") {
      await ctx.db.patch("leads", id, { status: "kontaktiran", updatedAt: now, lastActivityAt: now });
      await logActivity(ctx, id, { type: "status_changed", from: "novo", to: "kontaktiran" }, ctx.userId);
    } else {
      await ctx.db.patch("leads", id, { updatedAt: now, lastActivityAt: now });
    }
    return null;
  },
});
