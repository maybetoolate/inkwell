import { testkit } from "graphql-modules";
import type { AuthSession } from "../../src/auth.ts";
import { createApp, type AppAuth, type AppDependencies } from "../../src/app.ts";
import { User } from "../../src/domain/entities/user.ts";
import { commentModule } from "../../src/graphql/modules/comment/comment.module.ts";
import { postModule } from "../../src/graphql/modules/post/post.module.ts";
import { sharedModule } from "../../src/graphql/modules/shared/shared.module.ts";
import { userModule } from "../../src/graphql/modules/user/user.module.ts";
import { CommentRepository } from "../../src/repositories/comment.repository.ts";
import { PostRepository } from "../../src/repositories/post.repository.ts";
import { UserRepository } from "../../src/repositories/user.repository.ts";
import { Clock, IdGenerator, Logger, type LogFields } from "../../src/services/ports.ts";
import { createInMemoryDatabase, type InMemoryDatabase } from "./in-memory-database.ts";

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

const { mockModule } = testkit;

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
  const clock: Clock = { now: () => new Date("2026-01-02T09:00:00.000Z") };
  const ids: IdGenerator = { generate: () => `generated-${++sequence}` };

  const modules = [
    mockModule(sharedModule, {
      providers: [
        { provide: Clock, useValue: clock, global: true },
        { provide: IdGenerator, useValue: ids, global: true },
        { provide: Logger, useValue: logger, global: true },
      ],
    }),
    mockModule(postModule, {
      providers: [{ provide: PostRepository, useValue: database.repositories.posts, global: true }],
    }),
    mockModule(commentModule, {
      providers: [{ provide: CommentRepository, useValue: database.repositories.comments }],
    }),
    mockModule(userModule, {
      providers: [{ provide: UserRepository, useValue: database.repositories.users }],
    }),
  ];

  const session = createTestSession();
  const auth: AppAuth = {
    handler: async () => new Response("better-auth"),
    api: {
      getSession: async ({ headers }) =>
        headers.get("authorization") === "Bearer test-session" ? session : null,
    },
  };

  const dependencies: AppDependencies = { auth, logger, modules };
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
