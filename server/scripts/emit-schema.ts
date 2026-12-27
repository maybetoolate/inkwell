import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { printSchema } from "graphql";
import { createApplication } from "graphql-modules";
import { graphqlModules } from "../src/graphql/modules/index.ts";

/**
 * Emit the composed GraphQL SDL for clients and codegen. Modules contain only
 * schema and resolvers, so composing them does not require the runtime
 * database, services, or side-effect adapters.
 */
const schema = createApplication({ modules: graphqlModules }).schema;
const output = fileURLToPath(new URL("../schema.graphql", import.meta.url));
writeFileSync(output, `${printSchema(schema)}\n`);
console.log(`Wrote ${output}`);
