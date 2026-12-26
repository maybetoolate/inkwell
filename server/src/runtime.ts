import { createAuth, type Auth } from "./auth.ts";
import { createContainer, type Container } from "./container.ts";
import { BetterAuthUserRegistrar } from "./infrastructure/better-auth-user-registrar.ts";
import { SqliteDatabase } from "./infrastructure/database/sqlite-database.ts";
import { PinoLogger } from "./infrastructure/pino-logger.ts";
import type { Logger } from "./services/ports.ts";

export interface Runtime {
  readonly auth: Auth;
  readonly database: SqliteDatabase;
  readonly container: Container;
  readonly logger: Logger;
}

export interface RuntimeOptions {
  logger?: Logger;
}

/**
 * Main composition root. This is the only module that chooses concrete
 * infrastructure. To move to another database, construct that backend's
 * `Database` implementation (and matching auth adapter) here; app.ts, the
 * container, services, resolvers and CLIs stay unchanged.
 */
export function createRuntime(options: RuntimeOptions = {}): Runtime {
  const logger = options.logger ?? new PinoLogger();
  const database = new SqliteDatabase();
  logger.debug("Database connection ready", { location: database.location });
  const auth = createAuth(database.orm);
  const container = createContainer(database, {
    registrar: new BetterAuthUserRegistrar(auth),
    logger,
  });

  return {
    auth,
    database,
    container,
    logger,
  };
}
