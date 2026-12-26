import { createRuntime } from "../runtime.ts";

const runtime = createRuntime();
runtime.logger.debug("Applying database migrations", {
  database: runtime.database.location,
});
await runtime.database.migrate();
runtime.logger.info("Database migrations applied", {
  database: runtime.database.location,
});
await runtime.database.close();
