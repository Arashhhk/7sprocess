import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { AppError } from "@/lib/apiError";
import { COOKIE_NAMES } from "@/config/constants";

const ORDER_SCREEN_TOKEN_TYPE = "orderScreen";
// Order Screen stays unlocked for a work shift, not forever -- staff
// re-enters the password after this, same spirit as the customer access
// token model used elsewhere in this app.
const ORDER_SCREEN_SESSION_TTL = "12h";

/**
 * Issues a signed, short-lived Order Screen session token. Embeds the
 * Settings document's `orderScreenPasswordUpdatedAt` timestamp at the
 * moment the session was created -- if Admin later changes the password,
 * that timestamp moves forward and every previously-issued token instantly
 * fails verification (see verifyOrderScreenSession), with no separate
 * "session store" to manage.
 */
export function signOrderScreenSession(passwordUpdatedAt) {
  return jwt.sign(
    { type: ORDER_SCREEN_TOKEN_TYPE, pw: passwordUpdatedAt ? new Date(passwordUpdatedAt).getTime() : 0 },
    env.JWT_ACCESS_SECRET,
    { expiresIn: ORDER_SCREEN_SESSION_TTL }
  );
}

/**
 * Verifies an Order Screen session token against the CURRENT
 * orderScreenPasswordUpdatedAt value. Throws if the token is missing,
 * expired, malformed, or was issued before the password was last changed.
 */
export function verifyOrderScreenSession(token, currentPasswordUpdatedAt) {
  if (!token) throw AppError.unauthorized("Order Screen session required");
  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch {
    throw AppError.unauthorized("Order Screen session expired, please re-enter the password");
  }
  if (decoded.type !== ORDER_SCREEN_TOKEN_TYPE) {
    throw AppError.unauthorized("Invalid Order Screen session");
  }
  const currentStamp = currentPasswordUpdatedAt ? new Date(currentPasswordUpdatedAt).getTime() : 0;
  if (decoded.pw !== currentStamp) {
    throw AppError.unauthorized("Order Screen password has changed, please re-enter it");
  }
  return decoded;
}

export function extractOrderScreenToken(request) {
  return request.cookies.get(COOKIE_NAMES.ORDER_SCREEN_SESSION)?.value ?? null;
}

export function setOrderScreenSessionCookie(response, token) {
  response.cookies.set(COOKIE_NAMES.ORDER_SCREEN_SESSION, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return response;
}

export function clearOrderScreenSessionCookie(response) {
  response.cookies.set(COOKIE_NAMES.ORDER_SCREEN_SESSION, "", { path: "/", maxAge: 0 });
  return response;
}
