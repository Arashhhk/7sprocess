import { AppError } from "@/lib/apiError";

/**
 * Parses and validates a request's JSON body against a Zod schema.
 * Throws (via Zod's own error, caught by withErrorHandler) on invalid input.
 */
export async function validateBody(request, schema) {
  let json;
  try {
    json = await request.json();
  } catch {
    throw AppError.badRequest("Request body must be valid JSON");
  }
  return schema.parseAsync(json);
}

/**
 * Validates a URL's searchParams against a Zod schema. Converts
 * URLSearchParams into a plain object first since Zod schemas expect plain
 * objects.
 */
export async function validateQuery(searchParams, schema) {
  const asObject = Object.fromEntries(searchParams.entries());
  return schema.parseAsync(asObject);
}

/**
 * Validates a dynamic route param (e.g. `context.params.id`) against a Zod
 * schema — most commonly used for MongoDB ObjectId params.
 */
export async function validateParam(value, schema) {
  return schema.parseAsync(value);
}
