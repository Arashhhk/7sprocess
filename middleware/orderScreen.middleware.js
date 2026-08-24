import { extractOrderScreenToken, verifyOrderScreenSession } from "@/lib/orderScreenAuth";
import { settingsRepository } from "@/repositories/settings.repository";

/**
 * Gates Order Screen API routes: requires a valid, not-yet-invalidated
 * Order Screen session cookie (see lib/orderScreenAuth.js). This is
 * intentionally NOT tied to user auth at all -- staff never log in as a
 * User, they only ever enter the shared password.
 */
export async function requireOrderScreenSession(request) {
  const token = extractOrderScreenToken(request);
  const settings = await settingsRepository.getSingleton();
  verifyOrderScreenSession(token, settings.orderScreenPasswordUpdatedAt);
  return settings;
}
