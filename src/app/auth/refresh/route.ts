import { auth, withAuthErrorLog } from "@/lib/serverAuth";

export const POST = withAuthErrorLog("auth/refresh", auth.refreshHandler, { logBody: false });
