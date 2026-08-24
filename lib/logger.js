import { env } from "@/config/env";

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const currentLevel = env.NODE_ENV === "production" ? "info" : "debug";

function format(level, message, meta) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta && Object.keys(meta).length ? { meta } : {}),
  };
  return env.NODE_ENV === "production" ? JSON.stringify(entry) : entry;
}

function shouldLog(level) {
  return LEVELS[level] <= LEVELS[currentLevel];
}

export const logger = {
  error(message, meta = {}) {
    if (!shouldLog("error")) return;
    const payload = format("error", message, normalizeMeta(meta));
    // eslint-disable-next-line no-console
    console.error(payload);
  },
  warn(message, meta = {}) {
    if (!shouldLog("warn")) return;
    // eslint-disable-next-line no-console
    console.warn(format("warn", message, normalizeMeta(meta)));
  },
  info(message, meta = {}) {
    if (!shouldLog("info")) return;
    // eslint-disable-next-line no-console
    console.log(format("info", message, normalizeMeta(meta)));
  },
  debug(message, meta = {}) {
    if (!shouldLog("debug")) return;
    // eslint-disable-next-line no-console
    console.debug(format("debug", message, normalizeMeta(meta)));
  },
};

function normalizeMeta(meta) {
  if (meta instanceof Error) {
    return { name: meta.name, message: meta.message, stack: meta.stack };
  }
  return meta;
}
