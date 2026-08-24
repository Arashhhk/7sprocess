import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { AppError } from "@/lib/apiError";
import { env } from "@/config/env";
import { chatService } from "@/services/chat.service";
import { clubService } from "@/services/club.service";
import { apiSuccess } from "@/lib/apiResponse";

/**
 * This endpoint is meant to be hit on a schedule (e.g. a Vercel Cron job,
 * an external cron service, or a simple `curl` in a system crontab) as a
 * deterministic complement to MongoDB's TTL background sweep. The TTL
 * indexes on ChatRoom/ChatMessage (`expiresAt`, expireAfterSeconds: 0)
 * already delete expired documents automatically approximately once a
 * minute — this route just lets you force it, or run cleanup on a cadence
 * you control explicitly.
 *
 * Protected by a shared secret (CRON_SECRET) passed either as
 * `?secret=...` or an `Authorization: Bearer <secret>` header, so this
 * can't be triggered by arbitrary internet traffic.
 */
function assertAuthorized(request) {
  if (!env.CRON_SECRET) {
    // If no secret is configured, allow it (useful for local development)
    // but this should always be set in production.
    return;
  }

  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret");
  const headerSecret = request.headers.get("authorization")?.replace("Bearer ", "");

  if (querySecret !== env.CRON_SECRET && headerSecret !== env.CRON_SECRET) {
    throw AppError.unauthorized("Invalid or missing cron secret");
  }
}

async function runCleanup(request) {
  assertAuthorized(request);
  await connectToDatabase();
  const [chatResult, clubResult] = await Promise.all([
    chatService.cleanupExpiredChats(),
    clubService.cleanupExpiredAccess(),
  ]);
  return apiSuccess({ ...chatResult, ...clubResult }, "Expired chat + Club cleanup completed");
}

export const GET = withErrorHandler(runCleanup);
export const POST = withErrorHandler(runCleanup);
