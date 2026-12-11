import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { adminQuery } from "./lib/auth";
import { LEAD_SOURCES, LEAD_STATUSES, type LeadSource, type LeadStatus } from "./lib/constants";

/** Leads read for the summary. Beyond this, move the counts to @convex-dev/aggregate. */
const SCAN_LIMIT = 5000;
const DAY = 24 * 60 * 60 * 1000;

/**
 * Dashboard numbers. `now` comes from the client (rounded to the minute) so
 * the query stays cacheable; `weekStart` is the start of the client's week.
 */
export const summary = adminQuery({
  args: { now: v.number(), weekStart: v.optional(v.number()) },
  handler: async (ctx, { now, weekStart }) => {
    const since = weekStart ?? now - 7 * DAY;
    const leads: Doc<"leads">[] = await ctx.db.query("leads").order("desc").take(SCAN_LIMIT);

    const byStatus = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
    const bySource = Object.fromEntries(LEAD_SOURCES.map((s) => [s, 0])) as Record<LeadSource, number>;
    const unitCounts = new Map<string, number>();
    let newThisWeek = 0;
    let newPrevWeek = 0;
    for (const l of leads) {
      byStatus[l.status]++;
      bySource[l.source] = (bySource[l.source] ?? 0) + 1;
      if (l._creationTime >= since) newThisWeek++;
      else if (l._creationTime >= since - 7 * DAY) newPrevWeek++;
      for (const u of l.unitIds) unitCounts.set(u, (unitCounts.get(u) ?? 0) + 1);
    }

    // Walk the follow-up index oldest first and keep only open leads, so closed
    // leads with a stale follow-up never crowd out the count.
    const overdueOpen: Doc<"leads">[] = [];
    for await (const l of ctx.db
      .query("leads")
      .withIndex("by_nextFollowUp", (q) => q.gte("nextFollowUpAt", 0).lt("nextFollowUpAt", now))) {
      if (l.status !== "prodato" && l.status !== "izgubljen") overdueOpen.push(l);
      if (overdueOpen.length >= 1000) break;
    }

    const upcoming = await ctx.db
      .query("leads")
      .withIndex("by_nextFollowUp", (q) => q.gte("nextFollowUpAt", now).lt("nextFollowUpAt", now + 7 * DAY))
      .take(20);

    const pick = (l: Doc<"leads">) => ({
      _id: l._id,
      _creationTime: l._creationTime,
      name: l.name,
      status: l.status,
      source: l.source,
      temperature: l.temperature ?? null,
      unitIds: l.unitIds,
      nextFollowUpAt: l.nextFollowUpAt ?? null,
      assignedTo: l.assignedTo ?? null,
    });

    return {
      total: leads.length,
      truncated: leads.length === SCAN_LIMIT,
      newThisWeek,
      newPrevWeek,
      byStatus,
      bySource,
      overdueCount: overdueOpen.length,
      overdue: overdueOpen.slice(0, 10).map(pick),
      upcoming: upcoming.filter((l) => l.status !== "prodato" && l.status !== "izgubljen").map(pick),
      latest: leads.slice(0, 8).map(pick),
      topUnits: [...unitCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 10)
        .map(([unitId, count]) => ({ unitId, count })),
    };
  },
});
