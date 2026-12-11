import { ConvexError, v } from "convex/values";
import { internalMutation } from "./_generated/server";

/**
 * Called by Convex Auth only from sign-up, which this app does not export.
 * Refuse, so that even a future accidental export cannot create accounts.
 */
export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }),
  },
  returns: v.id("users"),
  handler: async () => {
    console.error("users.createUser: refused, sign-up is disabled (accounts come from admins:create)");
    throw new ConvexError({ code: "SIGN_UP_DISABLED" });
  },
});

/** Every sign-in: only active allowlisted admins get a session. */
export const onSignIn = internalMutation({
  args: {
    method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, { userId }) => {
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    if (admin === null || !admin.active) {
      console.warn("users.onSignIn: refused", {
        userId,
        reason: admin === null ? "no_admin_row" : "inactive",
      });
      throw new ConvexError({ code: "NOT_AN_ADMIN" });
    }
    await ctx.db.patch("admins", admin._id, { lastSignInAt: Date.now() });
    console.log("users.onSignIn: admin signed in", { adminId: admin._id });
    return null;
  },
});
