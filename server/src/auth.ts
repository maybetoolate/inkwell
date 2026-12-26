import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { SqliteOrm } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import { ALLOWED_ORIGINS, AUTH_BASE_URL, AUTH_SECRET } from "./env.ts";

/**
 * Build the Better Auth instance on top of the active database connection.
 * The auth library owns password hashing, account rows and session storage.
 */
export function createAuth(orm: SqliteOrm) {
  return betterAuth({
    baseURL: AUTH_BASE_URL,
    secret: AUTH_SECRET,
    trustedOrigins: ALLOWED_ORIGINS,
    database: drizzleAdapter(orm, {
      provider: "sqlite",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

export type AuthSession = NonNullable<
  Awaited<ReturnType<Auth["api"]["getSession"]>>
>;
