/**
 * A typed application error. Every deliberate failure thrown from a service
 * or middleware should be an AppError (or a ZodError, which the centralized
 * handler also understands) so the API always returns a consistent shape.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} statusCode
   * @param {string} [code] machine-readable error code for API consumers
   * @param {unknown} [details] extra context (validation issues, etc.)
   */
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR", details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = "Bad request", details) {
    return new AppError(message, 400, "BAD_REQUEST", details);
  }

  static unauthorized(message = "Unauthorized") {
    return new AppError(message, 401, "UNAUTHORIZED");
  }

  static forbidden(message = "Forbidden") {
    return new AppError(message, 403, "FORBIDDEN");
  }

  static notFound(message = "Resource not found") {
    return new AppError(message, 404, "NOT_FOUND");
  }

  static conflict(message = "Conflict", details) {
    return new AppError(message, 409, "CONFLICT", details);
  }

  static unprocessable(message = "Unprocessable entity", details) {
    return new AppError(message, 422, "UNPROCESSABLE_ENTITY", details);
  }

  static tooManyRequests(message = "Too many requests") {
    return new AppError(message, 429, "TOO_MANY_REQUESTS");
  }

  static internal(message = "Internal server error", details) {
    return new AppError(message, 500, "INTERNAL_ERROR", details);
  }
}
