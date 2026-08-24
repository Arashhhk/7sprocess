"use client";

// In-memory access token cache shared across the tab. The httpOnly refresh
// cookie (set by the backend on login/register/refresh) is what actually
// keeps the session alive across reloads — this is just a fast-path so we
// don't have to hit /api/auth/refresh on every single request.
let accessTokenMemory = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessTokenMemory = token;
}

export function getAccessToken() {
  return accessTokenMemory;
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
    .then(async (res) => {
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.success) {
        setAccessToken(null);
        return null;
      }
      setAccessToken(body.data.accessToken);
      return body.data.accessToken;
    })
    .catch(() => {
      setAccessToken(null);
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export class ApiError extends Error {
  constructor(message, status, code, errors) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

/**
 * Core request function. Always sends credentials (httpOnly cookies) and
 * attaches the in-memory access token as a Bearer header when present.
 * On a 401 (and only once), transparently tries to refresh the token and
 * retries the original request — so callers never have to think about
 * token expiry.
 */
async function request(path, { method = "GET", body, isForm = false, retry = true } = {}) {
  const headers = {};
  if (!isForm) headers["Content-Type"] = "application/json";
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, {
    method,
    headers,
    credentials: "include",
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  if (res.status === 401 && retry) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request(path, { method, body, isForm, retry: false });
    }
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // No body (e.g. some 204s) — fine.
  }

  if (!res.ok || json?.success === false) {
    throw new ApiError(
      json?.message || `Request failed (${res.status})`,
      res.status,
      json?.code,
      json?.errors
    );
  }

  return json ?? { success: true, data: null, message: "" };
}

export const api = {
  get: (path) => request(path, { method: "GET" }),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  delete: (path) => request(path, { method: "DELETE" }),
  postForm: (path, formData) => request(path, { method: "POST", body: formData, isForm: true }),
};
