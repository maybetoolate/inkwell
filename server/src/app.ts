import "reflect-metadata";
import { serve } from "@hono/node-server";
import { createYoga } from "graphql-yoga";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { ALLOWED_ORIGINS, PORT } from "./env.ts";
import { createGraphQL } from "./graphql/application.ts";
import type { RequestContext } from "./graphql/context.ts";
import { maskGraphQLError } from "./graphql/errors.ts";
import { createRuntime } from "./runtime.ts";

const { auth, container, database, logger } = createRuntime();

logger.debug("Applying database migrations", { database: database.location });
await database.migrate();
logger.debug("Database migrations complete", { database: database.location });
const seeded = await container.services.seed.seedIfEmpty();

const { plugins } = createGraphQL(container, database.orm);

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

/**
 * One Hono app exposes both REST (Better Auth) and GraphQL (Yoga) on a single
 * Node server. The outer middleware writes structured request logs through Pino.
 */
const server = serve({ fetch: app.fetch, port: PORT }, () => {
  logger.info(`Inkwell API ready at http://localhost:${PORT}`, {
    graphql: `http://localhost:${PORT}/graphql`,
    auth: `http://localhost:${PORT}/api/auth`,
    database: database.location,
    seeded,
  });
});

function shutdown() {
  logger.info("Shutting down Inkwell API");
  server.close(async () => {
    await database.close();
    logger.debug("Database connection closed", { database: database.location });
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
