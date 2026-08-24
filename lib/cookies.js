import { env } from "@/config/env";
import { COOKIE_NAMES } from "@/config/constants";
import { durationToMs } from "@/lib/jwt";

const isProd = env.NODE_ENV === "production";

/**
 * Sets both the access and refresh token cookies (httpOnly) on a response.
 * Tokens are also returned in the JSON body (see auth service) so clients
 * that prefer Authorization-header-based auth (mobile apps, etc.) can use
 * them directly instead of relying on cookies.
 */
export function setAuthCookies(response, { accessToken, refreshToken }) {
  response.cookies.set(COOKIE_NAMES.ACCESS_TOKEN, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: durationToMs(env.JWT_ACCESS_EXPIRES_IN) / 1000,
  });

  response.cookies.set(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: durationToMs(env.JWT_REFRESH_EXPIRES_IN) / 1000,
  });

  return response;
}

export function clearAuthCookies(response) {
  response.cookies.set(COOKIE_NAMES.ACCESS_TOKEN, "", { path: "/", maxAge: 0 });
  response.cookies.set(COOKIE_NAMES.REFRESH_TOKEN, "", { path: "/api/auth", maxAge: 0 });
  return response;
}

/**
 * Extracts the bearer token from the Authorization header, falling back to
 * the httpOnly access-token cookie.
 */
export function extractAccessToken(request) {
  const header = request.headers.get("authorization") || request.headers.get("Authorization");
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim();
  }
  return request.cookies.get(COOKIE_NAMES.ACCESS_TOKEN)?.value ?? null;
}

export function extractRefreshToken(request) {
  const bodyToken = request.headers.get("x-refresh-token");
  if (bodyToken) return bodyToken;
  return request.cookies.get(COOKIE_NAMES.REFRESH_TOKEN)?.value ?? null;
}
