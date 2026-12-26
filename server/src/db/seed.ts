import { createRuntime } from "../runtime.ts";

export { DEMO_ACCOUNTS } from "../services/seed.service.ts";

const isDirectRun = process.argv[1]?.endsWith("seed.ts") ?? false;

if (isDirectRun) {
  const runtime = createRuntime();
  await runtime.database.migrate();
  const seeded = await runtime.container.services.seed.seedIfEmpty();
  await runtime.database.close();
  runtime.logger.info(
    seeded
      ? "Seeded demo blog content."
      : "Database already has posts; skipping seed.",
  );
}
