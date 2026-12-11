import { auth, withAuthErrorLog } from "@/lib/serverAuth";

export const POST = withAuthErrorLog("auth/signin", auth.convexProxyHandler, { logBody: true });
