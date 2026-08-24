import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { optionalAuth } from "@/middleware/auth.middleware";
import { clubService } from "@/services/club.service";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * GET /api/club
 * The Club room, gated by the caller's own temporary access token:
 *  - `access`: the caller's own Club pass status (used for the countdown)
 *  - `room`: only populated while `access.hasAccess` is true — every other
 *    currently-valid member, plus the caller's own pending/incoming
 *    requests and open chats.
 *
 * Uses optionalAuth (not requireAuth) on purpose: a signed-out visitor is a
 * normal, expected state for this page (they just haven't ordered/signed in
 * yet) and should get back a real "no access" response to render the
 * Sign-in prompt — not a 401 that the frontend has to treat as an error.
 */
export const GET = withErrorHandler(async (request) => {
  await connectToDatabase();
  const user = await optionalAuth(request);

  if (!user) {
    return apiSuccess({ access: { hasAccess: false }, room: null }, "Signed out");
  }

  const access = await clubService.getMyAccess(user._id);
  if (!access.hasAccess) {
    return apiSuccess({ access, room: null }, "Club access status fetched");
  }

  const room = await clubService.getRoom(user._id);
  return apiSuccess({ access, room }, "Club room fetched");
});
