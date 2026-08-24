import { NextResponse } from "next/server";

/**
 * Every successful API response follows the same envelope so frontend
 * consumers can rely on a single shape:
 * { success: true, message, data, meta? }
 */
export function apiSuccess(data = null, message = "OK", status = 200, meta = undefined) {
  const body = { success: true, message, data };
  if (meta !== undefined) body.meta = meta;
  return NextResponse.json(body, { status });
}

export function apiCreated(data, message = "Created") {
  return apiSuccess(data, message, 201);
}

export function apiNoContent() {
  return new NextResponse(null, { status: 204 });
}

/**
 * Standard pagination meta helper.
 */
export function buildPaginationMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNextPage: page * limit < total,
    hasPrevPage: page > 1,
  };
}
