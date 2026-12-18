import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Checks `Authorization: Bearer <CRON_SECRET>` in constant time. Fails closed
 * when the header is missing or does not match.
 */
export function isAuthorizedCronRequest(
  authorizationHeader: string | null,
  secret: string,
) {
  const digest = (value: string) => createHash("sha256").update(value).digest();

  return timingSafeEqual(
    digest(authorizationHeader ?? ""),
    digest(`Bearer ${secret}`),
  );
}
