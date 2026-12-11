import { setupConvexAuthServer } from "@convex-dev/auth/ssr";
import { api } from "@convex/_generated/api";

/**
 * Convex Auth route handlers (mounted under src/app/auth/). Only the admin
 * sign-in is listed: there is no sign-up function to proxy (see convex/auth.ts).
 */
export const auth = setupConvexAuthServer({
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL!,
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  signIn: [api.auth.signInWithUsernamePassword],
  cookieOptions: { secure: process.env.NODE_ENV === "production" },
});
