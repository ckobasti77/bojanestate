import { auth, withAuthErrorLog } from "@/lib/serverAuth";

export const POST = withAuthErrorLog("auth/signout", auth.signOutHandler, { logBody: false });
