# Anti-slop plan: inkwell

Audited 2026-12-27 with the anti-slop-audit skill, based on [Yuri Mikhin](https://github.com/mikhin)'s [10 anti-AI slop moves for frontend projects going faster than humans can review](https://evilmartians.com/chronicles/ten-anti-ai-slop-moves-for-frontend-projects-going-faster-than-humans-can-review). The numbers below come from that run. Each rollout step measures again before it starts. The steps themselves are in [todo.md](todo.md).

## Fit

The project is becoming a product: it will outlive a quarter, be read by people beyond its author, and bugs have consequences. Its history is still one day old (10 commits, 1 author, no PR merges), so the baseline is green and the backlog is small. That makes this the cheapest moment to put prevention, CI, and the empty-then-small cleanup checks in place; scar rules wait for real incidents and mutation testing waits for a larger suite.

## Stack

- **UI framework:** React 19.3 + Vite 8 in the `client` workspace (no SSR/islands); no e2e tests.
- **Language:** TypeScript 7.1.2 in both workspaces (`strict` and `noUncheckedIndexedAccess` already on; `exactOptionalPropertyTypes` on server only).
- **Linter:** oxlint 1.99.0 (resolved in both packages), Prettier 3.10.3; separate `client/.oxlintrc.json` and `server/.oxlintrc.json`.
- **Unit tests:** `node:test` via `tsx` — 3 files / 10 tests (server only); the probe reports `none` because it does not recognise `node:test` through `tsx`. No e2e.
- **API:** GraphQL SDL + GraphQL Code Generator (`typescript`, `typescript-resolvers`, `graphql-modules`, `typescript-operations`, `typed-document-node`), with `pnpm codegen:check`; the single `fetch(` is Yoga's route handler on the server, not hand-written client fetching.
- **Package manager:** pnpm 12.18 workspace (`client`, `server`), Node 24+.
- **Git hooks:** lefthook — `pre-commit` runs Prettier on staged files and `pnpm lint` on the whole repo; `pre-push` runs `pnpm check`.
- **Agents:** no AGENTS.md / CLAUDE.md and no agent hooks. `.agent/skills` and `.agents/skills` hold only an Apollo Client skill installed from the package (gitignored).
- **CI:** none. GitHub remote is `github.com:maybetoolate/inkwell.git`, so rollout assumes GitHub Actions. None of `typecheck`, `lint`, `format:check`, `test`, `codegen:check`, `build` runs in CI today.

## Variants

The four choices from moves.md, **Variants**. Rollout steps follow the side chosen here. Option 1 is the default for every row; the team has not confirmed a switch.

| Point                        | Chosen                     | Why, in this repo's numbers                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint backlog                 | **Gradual** (Option 1)     | 33 non-generated warning hits in 15 files once the probe rules (minus skipped `explicit-module-boundary-types`) are on. Old code stays as-is; hooks deny warnings on changed files; a warnings review follows a month after the rules land. Switching to cleanup would cost 2–4 PRs to fix 33 hits (12 nested ternaries, 11 a11y, 4 regexes, 2 cognitive-complexity functions, 2 effect hits, 1 `!`, 1 nested template) and then no `warn` left; on this small set that is a reasonable alternative. |
| Mutation testing in CI       | **Not adopted (deferred)** | No Stryker runner for `node:test`; only 10 tests in 3 server files and zero client tests. Step 9 adds client unit tests; revisit mutation after the suite grows or moves to Vitest/Jest.                                                                                                                                                                                                                                                                                                             |
| `exactOptionalPropertyTypes` | **Always on** (Option 1)   | Server already has it on; client has 3 new errors in 3 files (`CommentsSection.tsx:80`, `Header.tsx:58`, `lib/apollo.ts:11`). Count-gating means leaving the client without it; the cost of always-on is one small PR.                                                                                                                                                                                                                                                                               |
| react-doctor                 | **Report** (Option 1)      | 0 errors, 16 warnings in 8 files, score `null`. A command plus a weekly scheduled report, no gate and no cleanup. Gating on errors costs no cleanup (errors are zero) and adds a ~3s scan to hook/CI; blocking warnings too would add a 16-warning cleanup.                                                                                                                                                                                                                                          |

## Assumptions

- Fit answer from the team: **becoming a product**; code lives past a quarter, is read by others, bugs matter.
- Default branch is `main`; branch protection is unknown and no PR merges exist (history is direct pushes). Rollout adds GitHub Actions on `push` and `pull_request`; requiring the CI checks in branch protection is a settings change outside the repo.
- Agent coverage is unknown: there is no rules file and no hook today. The plan adds `AGENTS.md` and wires a Claude Code `Stop` hook (`scripts/agent-check.sh`). If the team uses Cursor, Codex, Gemini CLI, or Copilot, wire the same script to that agent's after-turn hook if supported; otherwise pre-commit covers every agent that commits.
- Local development is on Android/Termux arm64. There, `knip` 6.58.0 and `react-doctor` 0.9.23 fail to load the native `oxc-resolver` android binding (`__emutls_get_address`); the audit measured them in a temp directory with `@oxc-resolver/binding-wasm32-wasi` force-installed as a fallback, and jscpd was measured with 4.0.5 because 5.4.4 ships no android-arm64 binary. CI on `ubuntu-latest` runs these normally; the rollout's root `dup` script should pin `jscpd@4.0.5` (plain threshold-0 gate once clones reach zero) or accept that local jscpd needs the CI-only 5.4+ binary.
- Existing deliberate choices kept: server oxlint ignores generated resolver/schema-types files; Prettier ignores generated files and SQL migrations; there are zero `eslint-disable`/`ts-ignore`/`as any` suppressions.
- The probe's generated config was not packaged; the exact oxlint JS-plugin rule list comes from `eslint-plugin-sonarjs` recommended + `eslint-plugin-react-you-might-not-need-an-effect` at the installed versions when step 5 runs.

## Where the project stands

| #   | Move                        | Status      | Measured                                                                                                                                                       | Verdict                                                                                                 |
| --- | --------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | API contract                | **done**    | GraphQL SDL → server resolver types + client `TypedDocumentNode`s; `codegen:check` passes (~10.6s); 0 hand-written client API types                            | Done; only CI wiring (step 2) and client generated-file lint ignore (step 5) remain.                    |
| 2   | Strict TypeScript           | **partial** | `strict` + `noUncheckedIndexedAccess` on both; `exactOptionalPropertyTypes` on server, 3 new errors on client                                                  | Enable on client (step 4).                                                                              |
| 3   | Linter as a behavior filter | **partial** | 123 raw warnings; 78 non-generated; 33 after excluding style-only `explicit-module-boundary-types`; current config has only React hooks/only-export-components | Adopt presets as warnings (step 5).                                                                     |
| 4   | Layer boundaries            | **missing** | 0 violations today; 0 import cycles; clean `domain → services → repository ports ← adapters` documented in README                                              | Add 3 server boundary rules at error (step 7).                                                          |
| 5   | Scar rules                  | **missing** | 0 fix/revert commits, 0 prohibition lines, no agent rules file; no qualifying incident                                                                         | No rule proposed yet; see Scar rule candidates.                                                         |
| 6   | Rules in front of the model | **missing** | No rules file, no agent hook; lefthook pre-commit formats + runs full `pnpm lint` (does not deny warnings), pre-push runs `pnpm check`                         | Add AGENTS.md/commands (step 1), agent hook + changed-files warning gate (step 3), trim last (step 12). |
| 7   | Mutation testing            | **n/a now** | No Stryker runner for `node:test`; 10 tests / 3 files server-only, 0 client tests; pure logic exists (Slug, Post, PostContent)                                 | Defer; add client pure-logic tests (step 9); revisit after suite grows.                                 |
| 8   | Dead code                   | **missing** | knip 6.58.0: 0 unused files, 9 findings in 6 files (1 unused devDependency, 8 unused exports/types); all verified by grep                                      | Cleanup + gate (step 6).                                                                                |
| 9   | Duplicates                  | **missing** | jscpd 4.0.5 probe thresholds: 8 raw clones / 84 duplicated lines (0.84%) = 3 distinct sites (tsx double-counted under JS + TSX)                                | Cleanup to zero + gate (step 8).                                                                        |
| 10  | CI gate                     | **missing** | 0 workflows; 6 check scripts unused by CI; 0 PR merges (direct pushes); 1/10 commits touched no code/config                                                    | Add CI for existing checks first (step 2), then gates with each check.                                  |
| +   | react-doctor                | **missing** | 0.9.23: 0 errors, 16 warnings in 8 files; score `null`; top: complexity 3, loading-flag 3, array-index key 2, Intl hoist 2, autofocus 2                        | Report variant: command (step 1) + weekly scheduled report (step 10).                                   |

### 1. API contract

Done. The GraphQL schema is emitted from the modules (`server/scripts/emit-schema.ts`), server resolvers are generated with `graphql-modules` types mapped to domain entities, and client operations in `client/src/lib/graphql/operations.graphql` generate `TypedDocumentNode`s. `pnpm codegen:check` regenerates and diffs the generated files and passes. Add `.gitattributes` `linguist-generated=true` for the four generated paths if desired; not required for correctness. Client lint currently scans `client/src/lib/graphql/generated.ts` (server ignores its generated files); step 5 adds the client ignore.

### 2. Strict TypeScript

Baseline `pnpm typecheck` passes: 0 errors (~3.9s). Already on in all projects: `strict`, `noUncheckedIndexedAccess`; server also has `exactOptionalPropertyTypes`, `noImplicitOverride`, `verbatimModuleSyntax`, `isolatedModules`. Client `exactOptionalPropertyTypes` produces 3 errors: `CommentsSection.tsx:80` and `Header.tsx:58` pass `image: string | null | undefined` to `AvatarProps.image?: string | null` (widen to `image?: string | null | undefined` or omit when undefined), and `lib/apollo.ts:11` passes `GraphQL17Alpha9Handler` where the incremental handler type expects `StreamInfoTrie | undefined` to match non-optional. No `noUncheckedIndexedAccess` work is needed — it is already on and clean. `no-non-null-assertion` is not yet enabled; one hit exists in `client/src/main.tsx:8` (`document.getElementById("root")!`).

### 3. Linter as a behavior filter

The probe ran oxlint **1.99.0**; the project also resolves oxlint **1.99.0** in both workspaces (no version upgrade needed before wiring). Raw probe output (all rules warnings, generated excluded only after the fact): 123 diagnostics. Removing generated files (`client/src/lib/graphql/generated.ts`, `server/src/graphql/modules/schema-types.ts`, generated `resolvers.ts`) leaves 78. Removing `typescript/explicit-module-boundary-types` (45 hits, inferred return-type style, no defect signal) leaves **33 warnings in 15 files**:

- sonarjs: 19 — `no-nested-conditional` 12 (EditorForm 3, DashboardPage 2, HomePage 3, PostCard, CommentsSection, Header, PostPage, server Post entity), `super-linear-regex` 4 (EditorForm title preview, Slug ×2, SignUp email), `cognitive-complexity` 2 (EditorForm 26, HomePage 24), `no-nested-template-literals` 1 (CommentsSection). Library-specific sonarjs rules for libraries not in the stack are left out by config comment.
- `react-you-might-not-need-an-effect/no-event-handler`: 2, both on `SignInPage.tsx:29` / `SignUpPage.tsx:25` "redirect when session exists" effects. These are plausibly intentional (handles an already-signed-in visitor/session arriving out of band), not a defect; keep them warning-level for the review.
- `jsx-a11y`: 11 — `prefer-tag-over-role` 8 (role `status`/`dialog` on div/span), `no-autofocus` 3 (EditorForm, SignInPage, SignUpPage).
- native: `typescript/no-non-null-assertion` 1 (client/src/main.tsx:8); `typescript/no-explicit-any` 0 non-generated (5 only in generated `schema-types.ts`); `typescript/consistent-type-definitions` 0 non-generated (38 in generated files). `no-useless-assignment` and `import/no-cycle` 0.
- Rule matches currently set to `warn`: only `react/only-export-components` (0 hits today). It stays `warn` until the warnings review (step 11), which promotes or drops it; it does not need a cleanup step.
- Skipped rule: `typescript/explicit-module-boundary-types` — 45 hits, style only. Test-runner rules (`vitest`/`jest`) and Playwright rules are n/a until such a runner/e2e exists.
- Generated-file exclusion is required in config: keep server `ignorePatterns`; add `client/src/lib/graphql/generated.ts` to client `ignorePatterns`.

Verdict: add sonarjs + effects plugin + jsx-a11y + `no-explicit-any` / `no-non-null-assertion` / `consistent-type-definitions` / `no-useless-assignment` / `import/no-cycle` as warnings in step 5. The hooks treat warnings as errors on changed files (step 3).

### 4. Layer boundaries

README documents: `GraphQL modules → Services → repository + Database ports ← adapters`, and "Resolvers ... never import the container or infrastructure"; also domain value objects/entities are framework-free. Today there are **0 violations** by import inspection: `domain/` has no imports outside `domain/`; `services/` import only domain, repository port files and `ports.ts`; `graphql/modules/**/*.module.ts` import only services, context, GraphQL Modules and generated resolver types; Drizzle/infrastructure are isolated under `repositories/drizzle`, `infrastructure`, `db`, `auth`, `runtime`. `import/no-cycle` reports 0 cycles.

Add three native `no-restricted-imports` overrides in `server/.oxlintrc.json` at `error` (each message says where the import belongs instead), plus `import/no-cycle` at `error` (0 hits):

1. `server/src/domain/**` — do not import anything outside `domain/` (no `services`, `repositories`, `graphql`, `infrastructure`, `db`, `container`, `runtime`, `app`). Message: domain must stay independent; move orchestration up to services or persistence down to adapters.
2. `server/src/services/**` — do not import `infrastructure/**`, `db/**`, `graphql/**`, `container.ts`, `runtime.ts`, or `repositories/drizzle/**` (import repository ports and `./ports.ts` only). Message: services depend on ports, not engines or transport.
3. `server/src/graphql/modules/**` — do not import `container.ts`, `runtime.ts`, `infrastructure/**`, `db/**`, or `repositories/**`. Message: resolvers read services from `context.injector` and never construct infrastructure.

No client boundary map is imposed: the client is a flat `components/pages/lib` tree with no documented layer contract. Optional future boundary if cache invariants firm up: ban direct `signIn`/`signUp`/`signOut` imports from `lib/auth-client` outside `lib/auth-actions.ts` (see scar watchlist).

### 5. Scar rules

None qualify yet. The probe found 0 fix/revert commits in the 18-month window and 0 prohibition/"run when" lines; there is no AGENTS.md/CLAUDE.md. No rule is proposed without an incident or a measured default cost. Two watchlist candidates for the team to confirm or discard:

- **Auth cache reset invariant** (commit `73fe5da`, README request-flow item 6): every successful sign-in/sign-up/sign-out must clear Apollo's viewer-scoped fields via `apolloClient.clearStore()`. If the team has seen or fears stale viewer data after identity change, a local rule banning direct `signIn`/`signUp`/`signOut` imports from `lib/auth-client` outside `lib/auth-actions.ts` matches the defect; current violations: 0 (grep upper bound: 1 file imports them). Message: "Auth changes must go through lib/auth-actions.ts so Apollo's viewer-scoped cache resets; use signInWithEmail / signUpWithEmail / signOutAndClearCache."
- **@defer/JIT split** (README JIT section, `graphql/jit.ts`): JIT flattens `@defer`/`@stream`; any new executor path must keep incremental directives off JIT. This is better pinned by a unit test than a lint rule; add it if a regression occurs.

### 6. Rules in front of the model

No agent rules file and no agent hooks. Lefthook is present: `pre-commit` runs Prettier `--write` on staged files then `pnpm lint` (whole repo, warnings not denied), `pre-push` runs `pnpm check` (~26.5s locally: typecheck 3.9s + lint 1.2s + format:check 5.3s + test 5.1s + codegen:check 10.6s). Step 1 creates `AGENTS.md` with the Conventions section and detector commands; step 3 wires a Claude Code `Stop` hook (`scripts/agent-check.sh`) plus changed-files warnings-as-errors in pre-commit. Other agents are covered only if their own hook is wired; pre-commit covers agents that commit.

### 7. Mutation testing

Deferred. There is pure domain logic worth protecting (`Slug`, `Post`, `PostContent`, `TextValueObject`), but Stryker has no dedicated runner for `node:test` and only 10 tests exist in 3 server test files; there are no client tests. Command-runner mutation could be narrow (one module's sibling test file), but the suite is too small to make survivors meaningful yet. Step 9 adds client unit tests for `client/src/lib/format.ts` (especially `safeNextPath` and `authErrorMessage`) using `node:test` + `tsx` (matching the server); after that, revisit with a Stryker command-runner config scoped to domain value objects once the suite grows or migrates to Vitest/Jest.

### 8. Dead code

knip 6.58.0 (no project config; defaults had no false-positive noise on the current tree): 0 unused files; 9 findings across 6 files — 1 unused devDependency and 8 unused exports/types. All held up under grep:

- `client/package.json`: `@graphql-codegen/typescript` unused in client (client uses `typescript-operations` + `typed-document-node`; server keeps its copy).
- `server/src/graphql/errors.ts`: `findDomainError` is used only in the same file (lines 37, 56) — drop export.
- `client/src/lib/auth-client.ts`: `authClient` is used only to destructure hooks in the same file — drop export.
- `client/src/components/Icons.tsx`: delete unused `CheckIcon`, `CloseIcon`, `UserIcon`, `LayersIcon`.
- `server/src/graphql/cache.ts`: `RESPONSE_CACHE_TTL_MS` used only in the same file (line 185) — drop export.
- `server/src/container.ts`: `Services` is used in the same file only — drop export.

No config entries or ignores are needed for the project findings; `knip.jsonc` was added in step 1 with one `ignoreDependencies` entry for the Termux WASI fallback (`@oxc-resolver/binding-wasm32-wasi`). Add further entries/ignores only if rollout encounters them, with a comment per entry. Add `deadcode` script and gate in CI and the agent hook once zero (step 6). Mock-drift check is n/a (0 `vi.mock`/`jest.mock`).

### 9. Duplicates

jscpd 4.0.5 with the probe's thresholds (min-lines 6, min-tokens 40; TS/JS/TSX/JSX/CSS/SCSS): 8 raw clones, 84 duplicated lines (0.84% of 9,963 lines / 114 files). jscpd 4 lists `.tsx` under both JavaScript and TSX, so after collapsing the double count there are **3 distinct sites**:

1. Server logic (10 lines): `cache.ts:68` `isRecord`/neighbourhood vs `modules-plugin.ts:14` — actually the identical `isAsyncIterable(value)` predicate (`typeof value === "object" && ... Symbol.asyncIterator ...`) in `cache.ts` and `modules-plugin.ts` (9 duplicated lines). Worth extracting to one shared async-iterable helper.
2. Auth pages (largest): `SignInPage.tsx` vs `SignUpPage.tsx`, 5 TSX clones (7–14 lines each, 43 duplicated lines per file, ~25% of each page) plus a JS-marked clone of the password field markup — the shared redirect/state wiring, error alert, password visibility toggle, and submit button. Worth extracting shared auth form pieces (e.g. `useAuthPage` or `AuthPasswordField` / `AuthErrorAlert`) while keeping the two pages' copy distinct.
3. Dashboard/PostPage (8 lines): identical meta row (`ClockIcon` reading time, `MessageCircleIcon` comment count, published date ternary). Worth a small shared `PostMeta` component.

Logic config uses `typescript,javascript`, minLines 6 / minTokens 40; markup config uses `tsx,jsx,css,scss`, minLines 15 / minTokens 100 (per recipe), both ignoring generated files/tests. With those two configs, step 1's `pnpm dup` reports 1 logic clone (9 lines, 0.26%) and 0 markup clones: the auth and meta clones are 7–14 lines each and fall below the markup threshold, so step 8 still merges the three audit sites manually. Backlog is small enough to clean to zero; then set `threshold: 0` in both configs and gate plain jscpd in pre-commit, agent hook, and CI (step 8). Semantic `--semantic` mode (548 MB model) is skipped at this codebase size; revisit if logic grows beyond a few thousand lines.

### 10. CI gate

No `.github/workflows` and no CI config. Every script in `package.json` (`typecheck`, `lint`, `format:check`, `test`, `codegen:check`, `build`, `check`) is not run in CI; only the local pre-push hook runs `pnpm check`. The remote is GitHub and history shows direct pushes to `main` (0 PR merges in 10 commits). Step 2 adds a GitHub Actions workflow on `push`/`pull_request` with Node 24 + pnpm 12 + frozen lockfile and named steps for `typecheck`, `lint`, `format:check`, `test`, `codegen:check`, `build`. No existing CI job sets a time budget: target ~2 minutes per run (local commands total ~38s, install/checkout dominates). Without PRs, CI is a post-push report until branch protection is enabled; hooks are the local gate. A changes job / path filter is not worth it yet: only 1 of 10 commits touched no code/config (10%). Later detector steps add named `deadcode` and `dup` steps; correct-on-push never blocks because hooks/pre-push run locally, but branch protection required checks are the durable gate.

### + react-doctor

react-doctor 0.9.23 (run with `--no-telemetry --no-supply-chain --json --blocking none`): 0 errors, 16 warnings in 8 client files (`client/src` scanned; score `null`). Top rules: `no-high-complexity-react-function` 3 (HomePage, DashboardPage, EditorForm), `no-loading-flag-reset-outside-finally` 3 (SignInPage ×2, SignUpPage), `no-array-index-as-key` 2 (PostPage, EditorForm), `js-hoist-intl` 2 (lib/format.ts), `no-autofocus` 2 (SignIn/SignUp), plus 1 each `prefer-use-effect-event` and `prefer-html-dialog` (ConfirmDialog), `url-prefilled-privileged-action` (safeNextPath in lib/format.ts — reading `next` from query string), `no-event-handler` (SignUpPage). No build-script eval/import-metadata findings. Report variant: add the `react-doctor` command in step 1 and a weekly scheduled full scan in step 10; no cleanup or blocking gate. If the team later chooses gating: errors are already zero, so cleanup is empty; warning blockers would need a 16-warning cleanup (split by rule group if desired). `react-doctor design` is an opt-in extra and not counted.

## When checks run

Seconds are from the audit run on the local host (warm dependencies). Each rollout step wires its check where this table puts it, times it again with the installed tool, and moves it to the next moment if it is over budget. `pnpm check` stays the pre-push full gate (~26.5s locally) and is not duplicated in the agent hook/CI as one monolith.

| Moment                                                                               | Budget                          | Checks (seconds here)                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------ | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent turn: after-turn hook (Claude Code `Stop`; other agents via pre-commit only)   | ~30 s total                     | Changed-files oxlint `--deny-warnings` (presets/effects/a11y/boundaries after steps 5/7; ~1s), typecheck ~3.9s, unit tests ~5.1s (plus client tests in step 9), knip ~4.4s after step 6 reaches zero, jscpd ~2.5s after step 8 reaches zero; total ~17s. react-doctor not run (report variant). |
| Pre-commit                                                                           | ~10 s                           | Prettier on staged files (existing), oxlint `--deny-warnings` on changed workspace files (step 3), jscpd threshold 0 ~2.5s after step 8; ~5s total.                                                                                                                                             |
| Push/PR CI (GitHub Actions; hooks are the local gate until branch protection exists) | target ~2 min (no existing job) | Named steps: `typecheck` ~3.9s, `lint` ~1.2s, `format:check` ~5.3s, `test` ~5.1s, `codegen:check` ~10.6s, `build` ~6.0s; later add `deadcode` ~4.4s and `dup` ~2.5s; install/checkout dominates.                                                                                                |
| Scheduled: weekly, read by repo maintainer (Saptarshi)                               | none                            | `pnpm -s react-doctor` full scan + full `pnpm -s dup` / jscpd report; one open issue updated each week. No mutation (not adopted).                                                                                                                                                              |
| Re-audit                                                                             |                                 | When step 12 lands, then quarterly or after a big change (new framework, team doubling).                                                                                                                                                                                                        |

## Scar rule candidates

None meet the "incident or measured cost" test yet. Watchlist for the team to confirm or discard:

| Incident or measured cost                                                                         | What the rule matches                                                                                                                        | Hits now (grep: an upper bound)                                    | Message (what failed, why, what instead)                                                                                                                                           |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Convention/commit `73fe5da` (centralized auth + Apollo cache reset); no shipped incident recorded | Importing `signIn`, `signUp`, `signOut` from `lib/auth-client` anywhere except `lib/auth-actions.ts`                                         | 1 importing file (auth-actions.ts); 0 violations; grep upper bound | "Auth mutations must go through lib/auth-actions.ts so apolloClient.clearStore() resets viewer-scoped cache fields; use signInWithEmail / signUpWithEmail / signOutAndClearCache." |
| README JIT section + `graphql/jit.ts`; no regression recorded                                     | A new execution path that compiles/executes documents without checking `shouldUseGraphQLJit` (not a simple syntax rule; unit test candidate) | 1 helper, used in `graphql/application.ts`; 0 violations           | "graphql-jit flattens @defer/@stream; keep incremental directives on GraphQL 17's incremental executor (see shouldUseGraphQLJit)."                                                 |

## Skipped

- **Mutation testing:** no Stryker runner for `node:test`, 10 tests in 3 files (0 client), pure logic not yet well covered. Revisit after step 9's client tests and when the suite grows or moves to Vitest/Jest; then use Stryker command runner scoped to a pure module.
- **`typescript/explicit-module-boundary-types`:** 45 hits, inferred-return-style only, no defect signal. Revisit if the team wants explicit return types.
- **Test lint rules (`vitest`/`jest` expect-expect, no-focused-tests) and Playwright rules:** no Vitest/Jest/e2e present. Revisit when those runners exist.
- **Mock drift check:** no `vi.mock`/`jest.mock` signals (0).
- **Semantic duplicates (`jscpd --semantic`):** 548 MB model for 3 duplicate sites / 5.6k source lines. Revisit if the codebase grows.
- **CI changes job / path filters:** only 1/10 commits touched no code or config. Revisit when the share grows.
- **Agent hooks for non-Claude agents:** no evidence of which agents the team uses; pre-commit covers commits, wire the same script if Cursor/Codex/Gemini/Copilot after-turn hooks are used.
- **Scar rules:** no fix/revert commits and no prohibition lines; watchlist only until an incident or measured cost exists.
- **react-doctor gating/warnings cleanup:** report variant; 0 errors, 16 warnings. Revisit if warnings should block or errors appear.

## Log

- **2026-12-27 — audit:** Probe ran with `node <skill-dir>/scripts/probe.mjs`. Its tsc/lint/knip/jscpd/react-doctor sections were skipped because npm rejected the root `devEngines` (`pnpm` required) and native android bindings were unavailable; reran the same tools/configs manually: oxlint 1.99.0 probe config (123 raw warnings), project tsc 7.1.2 (0 baseline errors; 3 client `exactOptionalPropertyTypes` errors), knip 6.58.0 (9 findings / 6 files), jscpd 4.0.5 (8 raw clones / 84 lines / 0.84%), react-doctor 0.9.23 (0 errors / 16 warnings). Baseline `pnpm lint` 1.2s, `pnpm typecheck` 3.9s, `pnpm test` 5.1s, `pnpm format:check` 5.3s, `pnpm build` 6.0s, `pnpm codegen:check` 10.6s — all pass. No rollout steps executed yet.
- **2026-12-28 — step 1 (`chore/anti-slop-detectors`, local branch; no `gh` CLI to open the PR):** Committed plan/todo, added root scripts `deadcode`/`dup`/`react-doctor`, `knip.jsonc`, `.jscpd.json`, `.jscpd.markup.json`, and `AGENTS.md`; added root devDependencies `knip` 6.58.0, `jscpd` 4.0.5, and `@oxc-resolver/binding-wasm32-wasi` 11.25.0. Deviation: the WASI binding is a direct devDependency ignored in `knip.jsonc` with a reason so `pnpm deadcode` loads oxc-resolver on the Android/Termux dev host (the native android binding fails); CI prefers its native binding. Numbers: `pnpm deadcode` 9 findings / 6 files (same as audit) plus 2 configuration hints (root and server `package.json` have `main: "index.js"` for a missing file; added to step 6); `pnpm dup` 1 logic clone / 9 lines (0.26%) + 0 markup clones with the recipe thresholds (the audit's 8 clones / 84 lines used 6/40 across all formats; the auth and meta clones are 7–14 lines, below markup's 15-line threshold, and stay in step 8); `pnpm react-doctor` 0 errors / 16 warnings (script is the canonical npx command, verified locally by invoking react-doctor 0.9.23 manually with the WASI fallback because this host's npm 12 rejects the root `pnpm` devEngines for npx and lacks `/usr/bin/env` for the bin shebang; Linux CI runs the script as written). `pnpm check` and `pnpm build` pass; no gates added. Verify on a real PR: none yet (no CI or schedule in this step).
