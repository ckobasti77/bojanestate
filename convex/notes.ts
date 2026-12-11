import { ConvexError, v } from "convex/values";
import { adminMutation, adminQuery } from "./lib/auth";
import { LIMITS } from "./lib/constants";
import { logActivity } from "./lib/leads";
import { cleanText } from "./lib/normalize";

function checkBody(body: string): string {
  const b = cleanText(body);
  if (!b || b.length > LIMITS.note) throw new ConvexError({ code: "INVALID", field: "body" });
  return b;
}

/** Notes of a lead, pinned first, newest first; `mine` marks the caller's own (editable) notes. */
export const forLead = adminQuery({
  args: { leadId: v.id("leads") },
  handler: async (ctx, { leadId }) => {
    const notes = await ctx.db
      .query("notes")
      .withIndex("by_lead", (q) => q.eq("leadId", leadId))
      .order("desc")
      .take(500);
    const admins = await ctx.db.query("admins").collect();
    const names = new Map(admins.map((a) => [a.userId, a.name]));
    return notes
      .map((n) => ({ ...n, authorName: names.get(n.authorId) ?? "Bivši admin", mine: n.authorId === ctx.userId }))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b._creationTime - a._creationTime);
  },
});

export const add = adminMutation({
  args: { leadId: v.id("leads"), body: v.string(), pinned: v.optional(v.boolean()) },
  returns: v.id("notes"),
  handler: async (ctx, { leadId, body, pinned }) => {
    const lead = await ctx.db.get("leads", leadId);
    if (!lead) throw new ConvexError({ code: "NOT_FOUND" });
    const text = checkBody(body);
    const noteId = await ctx.db.insert("notes", { leadId, authorId: ctx.userId, body: text, pinned: pinned ?? false });
    await logActivity(ctx, leadId, { type: "note_added", noteId, excerpt: text.slice(0, 160) }, ctx.userId);
    const now = Date.now();
    await ctx.db.patch("leads", leadId, { updatedAt: now, lastActivityAt: now });
    return noteId;
  },
});

/** Only the author can edit their note. */
export const edit = adminMutation({
  args: { id: v.id("notes"), body: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, body }) => {
    const note = await ctx.db.get("notes", id);
    if (!note) throw new ConvexError({ code: "NOT_FOUND" });
    if (note.authorId !== ctx.userId) throw new ConvexError({ code: "FORBIDDEN" });
    await ctx.db.patch("notes", id, { body: checkBody(body), editedAt: Date.now() });
    return null;
  },
});

/** Only the author can delete their note. */
export const remove = adminMutation({
  args: { id: v.id("notes") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const note = await ctx.db.get("notes", id);
    if (!note) return null;
    if (note.authorId !== ctx.userId) throw new ConvexError({ code: "FORBIDDEN" });
    await ctx.db.delete("notes", id);
    return null;
  },
});

/** Any admin can pin or unpin (pins are shared team context). */
export const setPinned = adminMutation({
  args: { id: v.id("notes"), pinned: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, pinned }) => {
    const note = await ctx.db.get("notes", id);
    if (!note) throw new ConvexError({ code: "NOT_FOUND" });
    await ctx.db.patch("notes", id, { pinned });
    return null;
  },
});
