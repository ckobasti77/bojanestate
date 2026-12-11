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

/**
 * Logs failed auth calls on the server (Vercel function logs), so a broken
 * production setup shows its real cause, e.g. `Could not find public function`
 * when Convex was not deployed. The browser still gets the generic message.
 * Error bodies never carry tokens: tokens only travel on success.
 */
export function withAuthErrorLog(
  route: string,
  handler: (request: Request) => Promise<Response>,
  { logBody }: { logBody: boolean },
) {
  return async (request: Request): Promise<Response> => {
    try {
      const res = await handler(request);
      if (res.status >= 400) {
        const body = logBody ? (await res.clone().text()).slice(0, 500) : "";
        console.error(`[${route}] ${res.status}`, body);
      }
      return res;
    } catch (e) {
      console.error(`[${route}] handler threw`, e);
      throw e;
    }
  };
}
