# Anti-slop TODO: inkwell

The rollout steps of [plan.md](plan.md), one PR each, in order. The anti-slop-rollout skill takes the first unchecked one. The numbers, the reasoning, and the history are in the plan.

New rules start as warnings that only changed files must pass, and CI gates come last. Old code stays as-is; a warning is promoted once it catches a real bug and turned off after a month of noise. The lint config ends this rollout with the warnings from step 5 still at `warn` until the review in step 11.

- [x] **1. Commit the audit plan and add the detector commands**: make knip, jscpd, and react-doctor reproducible as plain root scripts with configs and an agent rules file, with no gates yet.
  - Changes: `anti-slop/plan.md`, `anti-slop/todo.md`; root `package.json` scripts `deadcode` (knip), `dup` (jscpd logic + markup configs), `react-doctor` (`npx -y --min-release-age=7 react-doctor@latest --no-telemetry --no-supply-chain .`); root devDependencies `knip` ^6.58.0 and `jscpd` 4.0.5 (pin 4.0.5 because 5.4.4 has no android-arm64 binary on the dev host; gate uses threshold 0 after step 8); `knip.jsonc` (minimal; add entries/ignores only with comments if needed); `.jscpd.json` (logic: typescript/javascript, minLines 6, minTokens 40) and `.jscpd.markup.json` (tsx/jsx/css/scss, minLines 15, minTokens 100), both ignoring `**/node_modules/**`, `**/dist/**`, `**/*.test.*`, `**/generated/**`, `**/*.d.ts`; new `AGENTS.md` with the Conventions section and commands list (fix what a check finds, no new `!`/`as any`/disable comments, ignore entries need reasons, commands below).
  - Commands: `pnpm deadcode` → currently 9 findings / 6 files; `pnpm dup` → currently 8 raw clones / 84 lines (0.84%); `pnpm react-doctor` → currently 0 errors / 16 warnings. None of these fail the build yet.
  - Done when: all three commands run from the repo root and report those counts (or the updated ones), `AGENTS.md` exists, and nothing is gated.
  - Depends on: none

- [ ] **2. Add GitHub Actions CI for the existing checks**: put the green baseline behind a remote gate before adding more.
  - Changes: new `.github/workflows/ci.yml` triggered on `push` and `pull_request`; Node 24 + pnpm 12 (`pnpm/action-setup` with version from `packageManager`, `actions/setup-node` cache pnpm), `pnpm install --frozen-lockfile`; named steps `typecheck` (`pnpm typecheck`), `lint` (`pnpm lint`), `format:check` (`pnpm format:check`), `test` (`pnpm test`), `codegen:check` (`pnpm codegen:check`), `build` (`pnpm build`). Keep one `ci` job unless a slow step needs its own; full checkout so `codegen:check`'s `git diff --exit-code` works.
  - Commands: `pnpm check` (local equivalent), `pnpm build`; in CI: each named step.
  - Done when: the workflow is green on push and on a pull request; all six steps are separate named steps; the job is in branch protection's required checks if the team can set branch protection (note the gap if not).
  - Depends on: 1

- [ ] **3. Stop new slop at the agent turn and commit**: add the after-turn hook and make changed files pass warnings, while keeping existing whole-project checks fast.
  - Changes: copy `assets/agent-check.sh` to `scripts/agent-check.sh` and adapt it for pnpm/oxlint and this monorepo (changed-files oxlint `--deny-warnings` per workspace; whole-project `pnpm typecheck` and `pnpm test`; later add `deadcode`/`dup` once zero); add Claude Code `Stop` hook in `.claude/settings.json` (exit 2 returns findings); update `lefthook.yml` `pre-commit` `lint` job to run changed/staged files with warnings denied inside each workspace instead of whole-repo `pnpm lint`; keep Prettier staged job; add the hook/commands to `AGENTS.md` commands list. Do not gate react-doctor.
  - Commands: `scripts/agent-check.sh`; `pnpm lint`; planted warning in a changed file must fail the hook/pre-commit.
  - Done when: the hook and pre-commit reject a planted warning (e.g. nested ternary or `!`) in a changed file; typecheck/test/warning checks fit under ~30s for the agent hook and ~10s for pre-commit; `AGENTS.md` lists the commands; assumptions about non-Claude agents noted.
  - Depends on: 1, 2

- [ ] **4. Enable `exactOptionalPropertyTypes` on the client**: finish strict TypeScript across both workspaces.
  - Changes: `client/tsconfig.app.json` and `client/tsconfig.node.json` add `"exactOptionalPropertyTypes": true`; fix the 3 errors — `AvatarProps.image` in `client/src/components/Avatar.tsx` allows `string | null | undefined` (or callers omit undefined) for `CommentsSection.tsx:80` and `Header.tsx:58`; resolve `GraphQL17Alpha9Handler` optional stream-info assignment in `client/src/lib/apollo.ts:11` without `any`/`!`/ignore comments.
  - Commands: `pnpm typecheck`; `pnpm build`.
  - Done when: `pnpm typecheck` passes with the flag on in both client projects and the server keeps it on; no new suppressions.
  - Depends on: 1

- [ ] **5. Add the lint presets and safety rules as warnings**: bring in sonarjs, unnecessary-effects, jsx-a11y, and TypeScript shortcut rules without clearing the existing backlog.
  - Changes: root/per-package devDependencies `eslint-plugin-sonarjs` and (client) `eslint-plugin-react-you-might-not-need-an-effect`; update `client/.oxlintrc.json` and `server/.oxlintrc.json` with `jsPlugins` and the recommended sonarjs rule list (omit library-specific rules per comment), all as `warn`; client adds `jsx-a11y` recommended, and both add `typescript/no-explicit-any`, `typescript/no-non-null-assertion`, `typescript/consistent-type-definitions`, `no-useless-assignment`, `import/no-cycle` at `warn`; add `client/src/lib/graphql/generated.ts` to client `ignorePatterns` (server already ignores generated resolver/schema-types); leave `typescript/explicit-module-boundary-types` out with a comment (45 style-only hits); leave existing `react/only-export-components` at `warn` for the review in step 11; document cut sonarjs library rules in a config comment.
  - Commands: `pnpm lint`; `pnpm exec oxlint --deny-warnings <changed files>` via hook.
  - Done when: `pnpm lint` prints ~33 non-generated warnings across 15 files (12 nested conditionals, 11 a11y, 4 regex, 2 cognitive-complexity, 2 effect hits, 1 `!`, 1 nested template; 0 diagnostics in generated files) and exits 0; a planted nested ternary in a changed file fails the hook; oxlint 1.99.0 loads the JS plugins without crashing.
  - Depends on: 1, 3

- [ ] **6. Delete dead code and gate knip**: take the verified findings to zero and make dead code fail CI/hook.
  - Changes: remove unused `@graphql-codegen/typescript` from `client/package.json`; make `findDomainError` (`server/src/graphql/errors.ts`), `authClient` (`client/src/lib/auth-client.ts`), `RESPONSE_CACHE_TTL_MS` (`server/src/graphql/cache.ts`), and `Services` (`server/src/container.ts`) file-local; delete unused `CheckIcon`, `CloseIcon`, `UserIcon`, `LayersIcon` from `client/src/components/Icons.tsx`; remove the nonexistent `main: "index.js"` fields from root and server `package.json` (knip configuration hints); add named `deadcode` CI step in `.github/workflows/ci.yml` and add `pnpm deadcode` to the agent hook once zero; add narrow `knip.jsonc` entries only if needed with comments.
  - Commands: `pnpm deadcode`; `pnpm check`.
  - Done when: `pnpm deadcode` reports 0 issues and no configuration hints; CI `deadcode` step is green and required with `ci`; a planted unused export fails it.
  - Depends on: 1, 2, 3

- [ ] **7. Enforce server layer boundaries**: encode the README's documented architecture as three error-level import rules plus cycle detection.
  - Changes: `server/.oxlintrc.json` overrides for `src/domain/**`, `src/services/**`, and `src/graphql/modules/**` with native `no-restricted-imports` patterns and messages saying where the import belongs; `import/no-cycle` at `error`; keep generated files ignored. Rules: domain imports nothing outside `domain/`; services may import domain, repository ports, `./ports.ts` but not `infrastructure`, `db`, `graphql`, `container.ts`, `runtime.ts`, `repositories/drizzle`; graphql modules may import services/context/GraphQL Modules but not `container.ts`, `runtime.ts`, `infrastructure/**`, `db/**`, `repositories/**`.
  - Commands: `pnpm lint`; `pnpm check`.
  - Done when: `pnpm lint` reports 0 boundary/cycle violations on current code; a planted import from each forbidden layer fails with the configured message; no disable comments added.
  - Depends on: 5

- [ ] **8. Remove duplicate clones and gate jscpd**: merge the three clone sites, then turn the plain threshold-0 jscpd gate on everywhere.
  - Changes: extract the shared `isAsyncIterable` predicate used by `server/src/graphql/cache.ts` and `server/src/graphql/modules-plugin.ts` into one module; extract shared auth form helpers/components for `SignInPage.tsx` and `SignUpPage.tsx` (redirect/state wiring, password visibility field, error alert, submit button) without merging their distinct copy; extract the shared post meta row used by `DashboardPage.tsx` and `PostPage.tsx` into a component; set `"threshold": 0` in `.jscpd.json` and `.jscpd.markup.json`; add `dup` to the `pre-commit` hook, agent hook, and CI (named `dup` step).
  - Commands: `pnpm dup`; `pnpm check`.
  - Done when: both jscpd configs report 0 clones; a planted copy-pasted 8-line logic block fails pre-commit and CI; the existing auth pages still render and pass typecheck/build; `AGENTS.md` lists `pnpm dup`.
  - Depends on: 1, 2, 3

- [ ] **9. Add client unit tests for pure logic**: cover the client's pure helpers before considering mutation testing.
  - Changes: add `tsx` devDependency and a `test` script in `client/package.json` (`node --import tsx --test "test/**/*.test.ts"`, matching the server runner) so root `pnpm test` picks it up; add `client/test/format.test.ts` covering `safeNextPath` (relative paths allowed, absolute/protocol-relative/external rejected), `authErrorMessage` fallback and GraphQL error extraction, `formatDate`/`formatRelativeTime`, `initialsOf`, `wordCount`/`readingTimeOf`, `paragraphsOf`, `coverVariant`; add tests for any pure auth helpers if extracted in step 8.
  - Commands: `pnpm test`; `pnpm check`.
  - Done when: root `pnpm test` runs both server and client suites and all pass; a planted wrong `safeNextPath` behavior fails CI and the agent hook; CI `test` step stays under budget.
  - Depends on: 2, 3

- [ ] **10. Add the weekly scheduled anti-slop report**: keep `@latest` react-doctor and duplicate drift visible without blocking PRs.
  - Changes: `.github/workflows/anti-slop-report.yml` on weekly schedule (Mondays 06:00 UTC) and `workflow_dispatch`; one job posts/updates a single open issue titled `Anti-slop report`, assigned to repo maintainer (Saptarshi); body runs `pnpm -s react-doctor` full scan and a full `pnpm -s dup` / jscpd report; upload report artifacts; use the repo's Node/pnpm setup steps; no failure threshold.
  - Commands: manual `workflow_dispatch`; `pnpm react-doctor`; `pnpm dup`.
  - Done when: workflow runs green from `workflow_dispatch` and updates exactly one open issue with both report sections; it creates no PR-blocking check.
  - Depends on: 1, 2, 8

- [ ] **11. Review the warnings, a month after step 5 lands** (gradual backlog): promote what caught a real bug, turn off what only made noise, leave the rest until re-audit.
  - Changes: `client/.oxlintrc.json` and `server/.oxlintrc.json` only. Rules that caught a real bug (a PR or review names it) move to `error` once their old-code hits are fixed (small count in a follow-up or same PR; large count as its own step); rules that only produced noise are removed. Include existing `react/only-export-components`: promote it if desired (0 hits) or keep/remove with a reason. Do the same review for the 33 warning hits across 15 files; no cleanup PR is scheduled unless a rule is promoted.
  - Commands: none.
  - Done when: each promoted rule names its catch in the Log and a planted hit fails lint; each removed rule has a noise reason logged; `AGENTS.md` warnings statement still matches the config.
  - Depends on: step 5 merged at least a month earlier

- [ ] **12. Trim the agent rules file and delete `anti-slop/`**: leave only rules no check enforces.
  - Changes: `AGENTS.md` — delete every line a blocking check now covers (Conventions no-new-`!`/`as any` clauses once lint rules/errors and hooks cover them, any "run X" prose replaced by CI steps), keep product/architecture context and the commands list; remove `anti-slop/plan.md` and `anti-slop/todo.md`. Verify required checks match the plan's gates and name any gap (branch protection).
  - Commands: `pnpm check`; run each required CI check locally as needed; `gh api repos/{owner}/{repo}/branches/main/protection` (or rulesets) to compare required checks.
  - Done when: every deleted line is paired in the PR with the check that replaces it and a plant that check fails on; required checks match the plan's gates or the PR names the gap; `AGENTS.md` only says what no check can; `anti-slop/` is gone; final Log entry lists open items (warnings still at warn, mutation deferred, react-doctor report-only).
  - Depends on: the last step that adds or promotes a check (step 11)
