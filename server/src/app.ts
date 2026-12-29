import type { Module } from "graphql-modules";
import { createYoga } from "graphql-yoga";
import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AuthSession } from "./auth.ts";
import type { SqliteOrm } from "./db/index.ts";
import { ALLOWED_ORIGINS } from "./env.ts";
import { createGraphQL } from "./graphql/application.ts";
import type { RequestContext } from "./graphql/context.ts";
import { maskGraphQLError } from "./graphql/errors.ts";
import type { Logger } from "./services/ports.ts";

/** Narrow auth surface needed by the HTTP app (also easy to fake in tests). */
export interface AppAuth {
  handler: (request: Request) => Response | Promise<Response>;
  api: {
    getSession(options: { headers: Headers }): Promise<AuthSession | null>;
  };
}

export interface AppDependencies {
  auth: AppAuth;
  logger: Logger;
  /** Runtime-owned Drizzle handle; omit it when every repository provider is overridden. */
  orm?: SqliteOrm | undefined;
  /** Override GraphQL modules, e.g. with `mockModule` in tests. */
  modules?: Module[] | undefined;
}

/**
 * Build the Hono app from an already-constructed runtime. Migrations, seeding,
 * and network listening live in `main.ts`, so tests can exercise routes and
 * GraphQL with in-memory repositories without opening a port or database.
 */
export function createApp({ auth, logger, orm, modules }: AppDependencies): Hono {
  const { plugins } = createGraphQL({ orm, modules });

  const yoga = createYoga<{ request: Request }, RequestContext>({
    plugins,
    graphiql: true,
    graphqlEndpoint: "/graphql",
    logging: false,
    maskedErrors: { maskError: maskGraphQLError },
    cors: {
      origin: ALLOWED_ORIGINS,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Apollo-Require-Preflight"],
    },
    context: async ({ request }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      logger.debug("GraphQL request session resolved", {
        authenticated: session !== null,
        userId: session?.user.id ?? null,
      });
      return { session };
    },
  });

  const app = new Hono();

  app.use("*", async (c, next) => {
    const method = c.req.method;
    const path = c.req.path;
    const startedAt = performance.now();
    logger.debug("HTTP request received", { method, path });

    try {
      await next();
    } catch (error) {
      logger.error("HTTP request failed", {
        err: error,
        method,
        path,
        durationMs: Math.round(performance.now() - startedAt),
      });
      throw error;
    }

    const status = c.res.status;
    const fields = {
      method,
      path,
      status,
      durationMs: Math.round(performance.now() - startedAt),
    };

    if (status >= 500) {
      logger.error("HTTP request failed", fields);
    } else if (status >= 400) {
      logger.warn("HTTP request completed", fields);
    } else {
      logger.info("HTTP request completed", fields);
    }
  });

  app.all("/api/health", (c) => c.json({ ok: true, service: "inkwell-api" }));

  // Better Auth handles credentials and CSRF itself, but its responses carry no
  // CORS headers. Let Hono's CORS middleware add them for trusted origins so the
  // client can also talk to the API directly (VITE_API_URL).
  app.use(
    "/api/auth/*",
    cors({
      origin: ALLOWED_ORIGINS,
      credentials: true,
      allowMethods: ["POST", "GET", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization"],
      maxAge: 86400,
    }),
  );
  app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

  app.all("/graphql", (c) => yoga.fetch(c.req.raw));
  app.all("/", (c) =>
    c.json({
      name: "Inkwell API",
      graphql: "/graphql",
      auth: "/api/auth",
      health: "/api/health",
    }),
  );

  app.notFound((c) => c.json({ error: "Not found" }, 404));
  app.onError((_error, c) => c.json({ error: "Internal server error" }, 500));

  return app;
}
