import { NextResponse } from "next/server";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { AppError } from "@/lib/apiError";
import { logger } from "@/lib/logger";

/**
 * Wraps a Next.js App Router route handler so every thrown error — AppError,
 * ZodError, Mongoose errors, or anything unexpected — is converted into a
 * consistent JSON error response instead of leaking a stack trace or
 * crashing the function.
 *
 * Usage:
 *   export const POST = withErrorHandler(async (request, context) => { ... });
 */
export function withErrorHandler(handler) {
  return async function wrapped(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      return toErrorResponse(error, request);
    }
  };
}

function toErrorResponse(error, request) {
  const requestId = request?.headers?.get?.("x-request-id") ?? undefined;

  // Zod validation errors
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    logger.warn("Validation error", { path: request?.url, details });
    return NextResponse.json(
      {
        success: false,
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        errors: details,
      },
      { status: 400 }
    );
  }

  // Our own operational errors
  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      logger.error(error.message, { code: error.code, stack: error.stack, requestId });
    } else {
      logger.warn(error.message, { code: error.code, requestId });
    }
    return NextResponse.json(
      {
        success: false,
        message: error.message,
        code: error.code,
        ...(error.details ? { errors: error.details } : {}),
      },
      { status: error.statusCode }
    );
  }

  // Mongoose duplicate key error
  if (error?.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0] || "field";
    logger.warn("Duplicate key error", { field, requestId });
    return NextResponse.json(
      {
        success: false,
        message: `${field} already exists`,
        code: "DUPLICATE_KEY",
      },
      { status: 409 }
    );
  }

  // Mongoose validation error
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    logger.warn("Mongoose validation error", { details, requestId });
    return NextResponse.json(
      {
        success: false,
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        errors: details,
      },
      { status: 400 }
    );
  }

  // Mongoose invalid ObjectId cast
  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid value for field "${error.path}"`,
        code: "INVALID_ID",
      },
      { status: 400 }
    );
  }

  // Unknown / unexpected error — never leak internals to the client
  logger.error("Unhandled error", { message: error?.message, stack: error?.stack, requestId });
  return NextResponse.json(
    {
      success: false,
      message: "Internal server error",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
