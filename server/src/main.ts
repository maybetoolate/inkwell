import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { PORT } from "./env.ts";
import { createRuntime } from "./runtime.ts";

const runtime = createRuntime();
const { container, database, logger } = runtime;

logger.debug("Applying database migrations", { database: database.location });
await database.migrate();
logger.debug("Database migrations complete", { database: database.location });
const seeded = await container.services.seed.seedIfEmpty();
const app = createApp({
  auth: runtime.auth,
  logger,
  orm: database.orm,
});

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
