import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import process from "node:process";

/**
 * Dev runner: compile once with tsc (so `emitDecoratorMetadata` is emitted),
 * then keep `tsc --watch` and `node --watch dist/main.js` running together.
 */
const serverDir = fileURLToPath(new URL("..", import.meta.url));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

const initialBuild = spawnSync(pnpm, ["exec", "tsc"], {
  cwd: serverDir,
  stdio: "inherit",
});
if (initialBuild.status !== 0) process.exit(initialBuild.status ?? 1);

const children = [
  spawn(pnpm, ["exec", "tsc", "--watch", "--preserveWatchOutput"], {
    cwd: serverDir,
    stdio: "inherit",
  }),
  spawn(
    process.execPath,
    ["--watch", "--env-file-if-exists=.env", "./dist/main.js"],
    { cwd: serverDir, stdio: "inherit" },
  ),
];

let stopping = false;

function stop(signal = "SIGTERM", code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill(signal);
  process.exitCode = code;
}

for (const child of children) {
  child.on("exit", (code, signal) => {
    if (!stopping) stop("SIGTERM", signal ? 1 : (code ?? 1));
  });
}

process.on("SIGINT", () => stop("SIGINT", 0));
process.on("SIGTERM", () => stop("SIGTERM", 0));
