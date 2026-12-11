import { convexAuthNextjsProxy, nextjsProxyRedirect } from "@/lib/convexAuth";

const SIGN_IN = "/admin/prijava";

/**
 * /admin only: refresh the admin session before render and redirect by sign-in
 * state. This is UX; every Convex admin function checks the admin server-side.
 */
export default convexAuthNextjsProxy(async (request, { isAuthenticated }) => {
  const isSignIn = request.nextUrl.pathname === SIGN_IN;
  const authed = await isAuthenticated();
  if (!isSignIn && !authed) return nextjsProxyRedirect(request, SIGN_IN);
  if (isSignIn && authed) return nextjsProxyRedirect(request, "/admin");
});

export const config = {
  // The marketing site never runs the proxy; /auth/* handlers own their cookies.
  matcher: ["/admin", "/admin/:path*"],
};
