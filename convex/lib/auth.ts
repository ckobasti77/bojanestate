import { getAuthUserId } from "@convex-dev/auth/server";
import { customMutation, customQuery } from "convex-helpers/server/customFunctions";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";

export type AdminCtx = { userId: Id<"users">; admin: Doc<"admins"> };

/**
 * The caller's active admin row, or a ConvexError("UNAUTHORIZED").
 * Every admin query and mutation runs this server-side (via adminQuery /
 * adminMutation below); the /admin redirect in src/proxy.ts is only UX.
 */
export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<AdminCtx> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new ConvexError({ code: "UNAUTHORIZED" });
  }
  const admin = await ctx.db
    .query("admins")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (admin === null || !admin.active) {
    throw new ConvexError({ code: "UNAUTHORIZED" });
  }
  return { userId, admin };
}

/** Public query that only an active admin can run; `ctx.userId` / `ctx.admin` are set. */
export const adminQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const { userId, admin } = await requireAdmin(ctx);
    return { ctx: { userId, admin }, args: {} };
  },
});

/** Public mutation that only an active admin can run; `ctx.userId` / `ctx.admin` are set. */
export const adminMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const { userId, admin } = await requireAdmin(ctx);
    return { ctx: { userId, admin }, args: {} };
  },
});
