import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { adminMutation, adminQuery } from "./lib/auth";
import { normalizeEmail, isValidEmail } from "./lib/normalize";

/** Passwords the CLI hands out; the admin must change it at first sign-in. */
const TEMP_PASSWORD_LENGTH = 16;
const TEMP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
/** Convex Auth's default minimum (DEFAULT_MIN_PASSWORD_LENGTH). */
const MIN_PASSWORD_LENGTH = 8;

function temporaryPassword(): string {
  const bytes = new Uint8Array(TEMP_PASSWORD_LENGTH);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += TEMP_ALPHABET[b % TEMP_ALPHABET.length];
  return out;
}

/* ── CLI only (internal) ─────────────────────────────────────────────── */

/**
 * Create an admin account and return a temporary password.
 *   npx convex run admins:create '{"email":"ime@firma.rs","name":"Ime Prezime"}'
 * (add --prod for the production deployment). There is no public sign-up.
 */
export const create = internalMutation({
  args: { email: v.string(), name: v.string() },
  returns: v.object({ email: v.string(), temporaryPassword: v.string() }),
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const name = args.name.trim();
    if (!isValidEmail(email)) throw new ConvexError("Neispravna email adresa.");
    if (name.length === 0 || name.length > 120) throw new ConvexError("Neispravno ime.");

    const existing = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (existing !== null) {
      throw new ConvexError("Admin sa ovom adresom već postoji. Koristi admins:resetPassword.");
    }
    const taken = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, {
      username: email,
    });
    if (taken !== null) throw new ConvexError("Nalog sa ovom adresom već postoji.");

    // A user the app creates itself, recorded with the auth core as its docs
    // describe (markUserIdCreated), then given a username and a password.
    const userId = await ctx.db.insert("users", {});
    await ctx.runMutation(components.auth.public.markUserIdCreated, { userId });
    const setName = await ctx.runMutation(components.authUsername.public.setUsername, {
      userId,
      username: email,
    });
    if (!setName.success) throw new ConvexError(`Username: ${setName.userError.error}`);

    const password = temporaryPassword();
    const setPw = await ctx.runMutation(components.authPassword.public._internal_dangerous_setPassword, {
      userId,
      password,
      minimumLength: MIN_PASSWORD_LENGTH,
    });
    if (!setPw.success) throw new ConvexError(`Password: ${setPw.userError.error}`);

    await ctx.db.insert("admins", {
      email,
      name,
      userId,
      active: true,
      mustChangePassword: true,
      createdAt: Date.now(),
    });
    return { email, temporaryPassword: password };
  },
});

/** Issue a new temporary password (forgotten password). Signs out nothing by itself. */
export const resetPassword = internalMutation({
  args: { email: v.string() },
  returns: v.object({ email: v.string(), temporaryPassword: v.string() }),
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (admin === null) throw new ConvexError("Admin ne postoji.");
    const password = temporaryPassword();
    const setPw = await ctx.runMutation(components.authPassword.public._internal_dangerous_setPassword, {
      userId: admin.userId,
      password,
      minimumLength: MIN_PASSWORD_LENGTH,
    });
    if (!setPw.success) throw new ConvexError(`Password: ${setPw.userError.error}`);
    await ctx.db.patch("admins", admin._id, { mustChangePassword: true });
    return { email, temporaryPassword: password };
  },
});

/** Turn access off or on. A deactivated admin fails every admin function at once. */
export const setActive = internalMutation({
  args: { email: v.string(), active: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", normalizeEmail(args.email)))
      .unique();
    if (admin === null) throw new ConvexError("Admin ne postoji.");
    await ctx.db.patch("admins", admin._id, { active: args.active });
    if (!args.active) {
      // End their sessions too.
      const sessions = await ctx.runQuery(components.auth.public.listSessions, {
        userId: admin.userId,
      });
      await ctx.runMutation(components.auth.public.revokeSessions, {
        sessionIds: sessions.map((s) => s.sessionId),
      });
    }
    return null;
  },
});

export const list = internalQuery({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query("admins").collect()).map((a) => ({
      email: a.email,
      name: a.name,
      active: a.active,
      lastSignInAt: a.lastSignInAt ?? null,
    })),
});

/* ── App ─────────────────────────────────────────────────────────────── */

/**
 * The signed-in admin, or null. Returns only the caller's own row, so it is
 * safe without the admin guard (the shell uses it to tell "not an admin" apart).
 */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    if (admin === null || !admin.active) return null;
    return {
      userId,
      name: admin.name,
      email: admin.email,
      mustChangePassword: admin.mustChangePassword,
    };
  },
});

/** Active admins, for "Dodeljen" pickers and author names. */
export const listActive = adminQuery({
  args: {},
  handler: async (ctx) => {
    const admins = await ctx.db.query("admins").collect();
    return admins
      .filter((a) => a.active)
      .map((a) => ({ userId: a.userId, name: a.name, email: a.email }))
      .sort((a, b) => a.name.localeCompare(b.name, "sr"));
  },
});

/** Clears the "change your temporary password" flag after api.auth.changePassword succeeded. */
export const confirmPasswordChanged = adminMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await ctx.db.patch("admins", ctx.admin._id, { mustChangePassword: false });
    return null;
  },
});

/** Rename an admin (shown as note author and in "Dodeljen"). */
export const setName = internalMutation({
  args: { email: v.string(), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_email", (q) => q.eq("email", normalizeEmail(args.email)))
      .unique();
    if (admin === null) throw new ConvexError("Admin ne postoji.");
    const name = args.name.trim();
    if (name.length === 0 || name.length > 120) throw new ConvexError("Neispravno ime.");
    await ctx.db.patch("admins", admin._id, { name });
    return null;
  },
});
