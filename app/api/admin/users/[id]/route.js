import { connectToDatabase } from "@/database/connection";
import { withErrorHandler } from "@/lib/errorHandler";
import { requireAdmin } from "@/middleware/admin.middleware";
import { validateParam } from "@/middleware/validate.middleware";
import { objectIdSchema } from "@/validators/common.validator";
import { updateUserRoleSchema, updateUserActiveSchema } from "@/validators/user.validator";
import { userService } from "@/services/user.service";
import { logAdminAction } from "@/lib/auditLog";
import { apiSuccess } from "@/lib/apiResponse";
import { AppError } from "@/lib/apiError";

export const GET = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  const result = await userService.getById(id);
  return apiSuccess(result, "User fetched");
});

export const PATCH = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  if (id === admin._id.toString()) {
    throw AppError.badRequest("You cannot modify your own role/status through this endpoint");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    throw AppError.badRequest("Request body must be valid JSON");
  }

  let user;

  if (typeof body.role !== "undefined") {
    const { role } = await updateUserRoleSchema.parseAsync(body);
    user = await userService.setRole(id, role);
    await logAdminAction(request, admin, {
      action: "user.role.update",
      targetType: "User",
      targetId: id,
      metadata: { role },
    });
  }

  if (typeof body.isActive !== "undefined") {
    const { isActive } = await updateUserActiveSchema.parseAsync(body);
    user = await userService.setActive(id, isActive);
    await logAdminAction(request, admin, {
      action: "user.active.update",
      targetType: "User",
      targetId: id,
      metadata: { isActive },
    });
  }

  if (!user) {
    throw AppError.badRequest("Provide 'role' and/or 'isActive' to update");
  }

  return apiSuccess(user, "User updated");
});

export const DELETE = withErrorHandler(async (request, { params }) => {
  await connectToDatabase();
  const admin = await requireAdmin(request);
  const { id } = await params;
  await validateParam(id, objectIdSchema);

  if (id === admin._id.toString()) {
    throw AppError.badRequest("You cannot delete your own account");
  }

  const user = await userService.softDelete(id);

  await logAdminAction(request, admin, {
    action: "user.delete",
    targetType: "User",
    targetId: id,
  });

  return apiSuccess(user, "User deleted");
});
