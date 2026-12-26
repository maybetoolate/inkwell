const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://studio.apollographql.com",
];

export const PORT = Number(process.env.PORT ?? 4000);

const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

function resolveLogLevel(value: string | undefined): LogLevel {
  const level = (value ?? "debug").trim().toLowerCase();
  if ((LOG_LEVELS as readonly string[]).includes(level)) {
    return level as LogLevel;
  }
  throw new Error(`Invalid LOG_LEVEL "${value}". Expected one of: ${LOG_LEVELS.join(", ")}.`);
}

/** Minimum log level. Defaults to `debug` for local development. */
export const LOG_LEVEL = resolveLogLevel(process.env.LOG_LEVEL);

export const AUTH_BASE_URL = process.env.BETTER_AUTH_URL ?? `http://localhost:${PORT}`;

/**
 * Better Auth refuses to start without a secret in production. The fallback
 * keeps local `pnpm dev` friction-free; always set a real secret when deploying.
 */
export const AUTH_SECRET =
  process.env.BETTER_AUTH_SECRET ?? "inkwell-local-development-secret-change-me-in-production";

export const ALLOWED_ORIGINS = (process.env.CLIENT_ORIGINS?.split(",") ?? DEFAULT_ORIGINS)
  .map((origin) => origin.trim())
  .filter(Boolean);
