import { components, internal } from "./_generated/api";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";

/**
 * Admin-only auth (Convex Auth v2, username + password; the username is the
 * admin's email address).
 *
 * There is NO public sign-up: `signUpWithUsernamePassword` is deliberately not
 * exported, so no client can create an account. Accounts are created only by
 * the internal `admins:create` mutation (run from the CLI), and `onSignIn`
 * rejects any account without an active row in the `admins` allowlist.
 */
const auth = setupConvexAuth({
  component: components.auth,
  // Admin sessions: 7 days max, 12 h of inactivity.
  sessionMaxLifetimeSeconds: 7 * 24 * 60 * 60,
  refreshInactivityTimeoutSeconds: 12 * 60 * 60,
});
export const { signOut, refreshSession, isAuthenticated } = auth;

export const { signInWithUsernamePassword, changePassword } = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({
  createUser: internal.users.createUser,
  onSignIn: internal.users.onSignIn,
});
