# Inkwell agent guide

## Anti-slop checks

Rolled out step by step from `anti-slop/todo.md`; the reasoning is in `anti-slop/plan.md`.

- Fix what a check finds; don't silence it. No new `!`, `as any`, `@ts-expect-error`, or disable comments to get a check green.
- Lint warnings fail the hooks on changed files and only print in CI, so a new rule starts as a warning that touched code must pass. The agent hook also runs whole-project checks (typecheck, tests), so it can report a file the change didn't touch.
- Every ignore entry (knip `ignore`, jscpd `ignore`, lint `overrides`, a disable comment) carries a comment saying why. Review the lists when they grow: each entry is code a detector was told not to look at.
- A lint message says what failed, why the rule exists, and what to do instead.
- A project lint rule (`scripts/lint-rules/`) names the incident behind it (a commit, PR, or bug), or, for a rule that cancels a default the model brings from other codebases, the measured cost of that default. Neither, no rule.
- After fixing a bug, or a regression a review catches, suggest the lint rule or test that would have caught it (the incident, what it matches, its message), or say why no check can. Write it only when asked.
- Scores (react-doctor) are diagnostics, not targets. Don't change code to move a number.

## Toolchain

- Bun 1.4+ runs the dev watcher, tests, and TypeScript scripts (`schema:emit`, `db:migrate`, `db:seed`); CI installs Bun 1.4.5.
- Node 24 runs the compiled production build and start (`pnpm build`, `pnpm start`).
- Server decorator metadata comes from `experimentalDecorators` + `emitDecoratorMetadata`, so GraphQL Modules resolves class-token constructor parameters without explicit `@Inject`; keep `@Inject(...)` only for `InjectionToken` parameters such as `DrizzleSqlite`.

Commands:

- `scripts/agent-check.sh`: after-turn hook — changed-files oxlint (`--deny-warnings`), typecheck, unit tests, dead code, and duplicate checks; exits 2 with findings
- `pnpm check`: typecheck, lint, format check, tests, and GraphQL codegen freshness
- `pnpm deadcode`: unused files, exports, and dependencies (knip); gates the agent hook and CI
- `pnpm dup`: duplicated logic and markup (jscpd); gates the agent hook, pre-commit, and CI
- `pnpm react-doctor`: React diagnostics; report only for now
