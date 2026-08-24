import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { clubRepository } from "@/repositories/club.repository";
import { clubService } from "@/services/club.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const access = await clubRepository.findById(id);
  return apiSuccess(access, "Club access record fetched");
});

/** Admin force-revoke: immediately ends a user's Club access. */
export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const access = await clubService.adminRevokeAccess(id);

  await logAdminAction(request, admin, {
    action: "club.revoke_access",
    targetType: "Club",
    targetId: id,
  });

  return apiSuccess(access, "Club access revoked by admin");
});
