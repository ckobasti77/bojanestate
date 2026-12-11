import { httpRouter, type FunctionArgs } from "convex/server";
import { internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";

const http = httpRouter();

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Constant-time string comparison (both sides hashed first, so lengths match). */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Website lead intake. Called only server-to-server by the Next.js
 * /api/contact route with `Authorization: Bearer $LEADS_INGEST_SECRET`;
 * no CORS headers, so browsers can't call it cross-origin.
 *
 * Body: { lead: {...form fields mapped by /api/contact}, ip: string }
 * 200 { ok: true } · 400 invalid · 401 bad secret · 429 rate limited
 */
http.route({
  path: "/leads/ingest",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const auth = request.headers.get("Authorization") ?? "";
    const expected = `Bearer ${env.LEADS_INGEST_SECRET}`;
    if (env.LEADS_INGEST_SECRET.length < 24 || !(await safeEqual(auth, expected))) {
      return json(401, { ok: false, error: "unauthorized" });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json(400, { ok: false, error: "invalid", field: "body" });
    }
    if (typeof body !== "object" || body === null) return json(400, { ok: false, error: "invalid" });
    const { lead, ip, website } = body as { lead?: unknown; ip?: unknown; website?: unknown };

    // Honeypot: a bot filled the hidden field. Pretend success, store nothing.
    if (typeof website === "string" && website.trim() !== "") {
      return json(200, { ok: true });
    }
    if (typeof lead !== "object" || lead === null) return json(400, { ok: false, error: "invalid" });

    const ipHash = await sha256Hex(`aura-lead:${typeof ip === "string" ? ip : "unknown"}`);
    try {
      const result = await ctx.runMutation(internal.ingest.submitWebsiteLead, {
        // Shape is checked by the mutation's argument validator (throws → 400).
        ...(lead as Omit<FunctionArgs<typeof internal.ingest.submitWebsiteLead>, "ipHash">),
        ipHash,
      });
      if (result.ok) return json(200, { ok: true });
      if (result.error === "rate_limited") return json(429, result);
      return json(400, result);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (message.includes("ArgumentValidationError")) {
        // Wrong field types or unknown fields.
        return json(400, { ok: false, error: "invalid" });
      }
      console.error("lead ingest failed", message);
      return json(500, { ok: false, error: "server" });
    }
  }),
});

export default http;
