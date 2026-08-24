import { PAGINATION_DEFAULTS } from "@/config/constants";

/**
 * Parses `page` / `limit` / `sort` query params from a URL's searchParams
 * into a safe, bounded shape used by repository `.list()` methods.
 *
 * `sort` accepts a comma-separated list of fields, each optionally prefixed
 * with `-` for descending order, e.g. `sort=-createdAt,price`.
 */
export function parseListQuery(searchParams, { defaultSort = "-createdAt" } = {}) {
  const page = Math.max(1, parseInt(searchParams.get("page"), 10) || PAGINATION_DEFAULTS.PAGE);
  const rawLimit = parseInt(searchParams.get("limit"), 10) || PAGINATION_DEFAULTS.LIMIT;
  const limit = Math.min(Math.max(1, rawLimit), PAGINATION_DEFAULTS.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const sortParam = searchParams.get("sort") || defaultSort;
  const sort = sortParam.split(",").reduce((acc, field) => {
    const trimmed = field.trim();
    if (!trimmed) return acc;
    if (trimmed.startsWith("-")) {
      acc[trimmed.slice(1)] = -1;
    } else {
      acc[trimmed] = 1;
    }
    return acc;
  }, {});

  return { page, limit, skip, sort };
}
