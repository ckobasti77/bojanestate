import { HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";

/** Website lead intake limits (POST /leads/ingest). */
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  /** Per client IP (hashed): 5 submissions, refilling one every 2 minutes. */
  leadPerIp: { kind: "token bucket", rate: 5, period: 10 * MINUTE, capacity: 5 },
  /** Per email / phone: 3 an hour. */
  leadPerContact: { kind: "token bucket", rate: 3, period: HOUR, capacity: 3 },
  /** Whole site: a brake against floods. */
  leadGlobal: { kind: "fixed window", rate: 300, period: HOUR },
});
