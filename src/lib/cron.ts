import { timingSafeEqual } from "node:crypto";

/**
 * True when a request carries the cron secret. Vercel sends
 * `Authorization: Bearer <CRON_SECRET>` on every cron run. With no secret
 * configured, every request is refused, so the endpoint is never open by
 * accident (otherwise "Bearer undefined" could match).
 */
export function isAuthorizedCronRequest(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization);
  // timingSafeEqual needs equal lengths; a different length is a mismatch.
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
