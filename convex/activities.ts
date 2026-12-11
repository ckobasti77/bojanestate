import { v } from "convex/values";
import { adminQuery } from "./lib/auth";

/** Timeline of a lead, newest first, with actor names (null actor = website / system). */
export const forLead = adminQuery({
  args: { leadId: v.id("leads"), limit: v.optional(v.number()) },
  handler: async (ctx, { leadId, limit }) => {
    const rows = await ctx.db
      .query("activities")
      .withIndex("by_lead", (q) => q.eq("leadId", leadId))
      .order("desc")
      .take(Math.min(Math.max(limit ?? 200, 1), 500));
    const admins = await ctx.db.query("admins").collect();
    const names = new Map(admins.map((a) => [a.userId, a.name]));
    return rows.map((r) => ({
      _id: r._id,
      _creationTime: r._creationTime,
      data: r.data,
      actorName: r.actorId ? (names.get(r.actorId) ?? "Bivši admin") : null,
    }));
  },
});
