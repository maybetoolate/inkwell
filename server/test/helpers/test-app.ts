import type { AuthSession } from "../../src/auth.ts";
import { createApp, type AppAuth, type AppDependencies } from "../../src/app.ts";
import { createContainer } from "../../src/container.ts";
import { User } from "../../src/domain/entities/user.ts";
import type { LogFields, Logger } from "../../src/services/ports.ts";
import {
  createInMemoryDatabase,
  type InMemoryDatabase,
} from "./in-memory-database.ts";

export interface CapturedLog {
  level: "debug" | "info" | "warn" | "error";
  message: string;
  fields: LogFields | undefined;
}

export interface TestUser {
  id: string;
  name: string;
  email: string;
}

export const TEST_USER: TestUser = {
  id: "user-maya",
  name: "Maya Chen",
  email: "maya@inkwell.test",
};

export function createTestUser(overrides: Partial<TestUser> = {}): User {
  const identity = { ...TEST_USER, ...overrides };
  const now = new Date("2026-01-01T00:00:00.000Z");
  return new User({
    id: identity.id,
    name: identity.name,
    email: identity.email,
    emailVerified: true,
    image: null,
    createdAt: now,
    updatedAt: now,
  });
}

export function createTestSession(user: TestUser = TEST_USER): AuthSession {
  return {
    session: {
      id: "session-1",
      token: "test-token",
      userId: user.id,
      expiresAt: new Date("2099-01-01T00:00:00.000Z"),
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      ipAddress: null,
      userAgent: null,
    },
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: true,
      image: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    },
  } as unknown as AuthSession;
}

export interface TestHarness {
  app: ReturnType<typeof createApp>;
  database: InMemoryDatabase;
  logs: CapturedLog[];
  session: AuthSession;
}

export function createTestHarness(): TestHarness {
  const database = createInMemoryDatabase();
  const user = createTestUser();
  database.insertUser(user);

  const logs: CapturedLog[] = [];
  const logger: Logger = {
    debug: (message, fields) => logs.push({ level: "debug", message, fields }),
    info: (message, fields) => logs.push({ level: "info", message, fields }),
    warn: (message, fields) => logs.push({ level: "warn", message, fields }),
    error: (message, fields) => logs.push({ level: "error", message, fields }),
  };

  let sequence = 0;
  const container = createContainer(database, {
    registrar: { register: async () => ({ id: `registered-${++sequence}` }) },
    clock: { now: () => new Date("2026-01-02T09:00:00.000Z") },
    ids: { generate: () => `generated-${++sequence}` },
    logger,
  });

  const session = createTestSession();
  const auth: AppAuth = {
    handler: async () => new Response("better-auth"),
    api: {
      getSession: async ({ headers }) =>
        headers.get("authorization") === "Bearer test-session" ? session : null,
    },
  };

  const dependencies: AppDependencies = { auth, container, logger };
  return { app: createApp(dependencies), database, logs, session };
}

export async function postGraphQL<T>(
  app: ReturnType<typeof createApp>,
  options: {
    query: string;
    variables?: Record<string, unknown>;
    authenticated?: boolean;
  },
): Promise<{ data?: T; errors?: Array<{ message: string; extensions?: { code?: string } }> }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (options.authenticated) headers.authorization = "Bearer test-session";
  const response = await app.request("/graphql", {
    method: "POST",
    headers,
    body: JSON.stringify({
      query: options.query,
      variables: options.variables ?? {},
    }),
  });
  return (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string; extensions?: { code?: string } }>;
  };
}
