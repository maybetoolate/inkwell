import type { Repositories } from "../repositories/repositories.ts";

/**
 * Database port. A backend owns its connection, migrations and repository
 * adapters. Services, GraphQL resolvers and the container depend on this
 * interface only.
 *
 * To support another database (for example PostgreSQL):
 *   1. Add a schema for that engine.
 *   2. Implement the repository interfaces with that engine's driver.
 *   3. Add a sibling class implementing `Database` that returns them.
 *   4. Select it in `runtime.ts` and point Better Auth at the same instance.
 */
export interface Database {
  /** Human-readable target for logs (file path, host/database, ...). */
  readonly location: string;

  /** Repository adapters bound to this database. */
  readonly repositories: Repositories;

  /** Apply every pending migration. */
  migrate(): Promise<void>;

  /** Release the underlying connection during shutdown. */
  close(): Promise<void>;
}
