import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { printSchema } from "graphql";
import { createApplication } from "graphql-modules";
import type { SqliteOrm } from "../src/db/index.ts";
import { DrizzleSqlite } from "../src/infrastructure/database/drizzle-sqlite.token.ts";
import { graphqlModules } from "../src/graphql/modules/index.ts";
import { Clock, IdGenerator, Logger, NOOP_LOGGER } from "../src/services/ports.ts";

/**
 * Emit the composed GraphQL SDL for clients and codegen. GraphQL Modules
 * instantiates singleton providers while composing the application, so this
 * build-time tool supplies inert stand-ins; no repository method is called.
 */
const schema = createApplication({
  modules: graphqlModules,
  providers: [
    { provide: DrizzleSqlite, useValue: {} as SqliteOrm },
    { provide: Clock, useValue: { now: () => new Date(0) } satisfies Clock },
    { provide: IdGenerator, useValue: { generate: () => "" } satisfies IdGenerator },
    { provide: Logger, useValue: NOOP_LOGGER },
  ],
}).schema;
const output = fileURLToPath(new URL("../schema.graphql", import.meta.url));
writeFileSync(output, `${printSchema(schema)}\n`);
console.log(`Wrote ${output}`);
