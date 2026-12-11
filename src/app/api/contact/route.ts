import { NextResponse } from "next/server";
import { toIngestLead } from "@/lib/leads/payload";

/**
 * Website lead intake for ContactForm and EnquireModal. Forwards to the Convex
 * HTTP action POST /leads/ingest (convex/http.ts) with the shared secret and
 * the client IP (for rate limiting). Responses keep the forms' contract:
 * 2xx = success, anything else = their generic error.
 */
const MAX_BODY = 20_000;

function clientIp(request: Request): string {
  // Vercel sets these itself and strips client-supplied values; a spoofed
  // x-forwarded-for is only used as a last resort (non-Vercel hosting).
  const trusted = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-real-ip");
  if (trusted) return trusted.split(",")[0]!.trim();
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",").pop()!.trim();
  return "unknown";
}

export async function POST(request: Request) {
  const siteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;
  const secret = process.env.LEADS_INGEST_SECRET;
  if (!siteUrl || !secret) {
    console.error("/api/contact: NEXT_PUBLIC_CONVEX_SITE_URL or LEADS_INGEST_SECRET is not set");
    return NextResponse.json({ success: false }, { status: 500 });
  }

  const text = await request.text();
  if (text.length > MAX_BODY) return NextResponse.json({ success: false }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) return NextResponse.json({ success: false }, { status: 400 });
  const mapped = toIngestLead(body as Record<string, unknown>);
  if (!mapped) return NextResponse.json({ success: false }, { status: 400 });

  try {
    const res = await fetch(`${siteUrl}/leads/ingest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify({ lead: mapped.lead, website: mapped.website, ip: clientIp(request) }),
      cache: "no-store",
    });
    const result = (await res.json().catch(() => ({}))) as { error?: string; field?: string };
    if (res.ok) return NextResponse.json({ success: true });
    return NextResponse.json({ success: false, error: result.error, field: result.field }, { status: res.status });
  } catch (e) {
    console.error("/api/contact: Convex ingest unreachable", e);
    return NextResponse.json({ success: false }, { status: 502 });
  }
}
