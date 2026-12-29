# Inkwell

A small editorial demo blog — read slowly, write often. Inkwell pairs a **Better Auth** email/password setup backed by **Drizzle ORM + SQLite** with a **GraphQL Yoga + GraphQL Modules** API and a polished **React 19 + Apollo Client 4** frontend that streams comments with `@defer`.

## Stack

| Layer   | Tools                                                                                                                                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API     | Hono 5 on `@hono/node-server`, GraphQL Yoga 6, GraphQL Modules 4, Envelop `useDataLoader` + `useGraphQlJit` + `useResponseCache`, GraphQL 17 (with incremental delivery), Bun 1.4 dev/tests/scripts, Node 24 `tsc` build |
| Auth    | Better Auth 1.7 (`emailAndPassword`, 7-day cookie sessions) via `drizzleAdapter`                                                                                                                                         |
| Data    | SQLite (`better-sqlite3`), Drizzle ORM, drizzle-kit migrations                                                                                                                                                           |
| Logging | Pino 10 structured JSON logs behind a `Logger` port (`LOG_LEVEL`, default `debug`)                                                                                                                                       |
| Web     | React 19, Vite 8, Apollo Client 4 (`GraphQL17Alpha9Handler`), React Router 7, Better Auth React client                                                                                                                   |
| Codegen | GraphQL Code Generator 8 (`typescript`, `typescript-resolvers`, `typescript-operations`, `typed-document-node`, `graphql-modules` preset)                                                                                |

## Features

- Published journal feed, featured story, and reading-time estimates
- Post detail page where comments arrive in a deferred fragment (`... @defer`)
- Email/password sign up, sign in, sign out, and a one-click demo sign-in
- Write, edit, publish/unpublish, and delete posts with a live preview
- Drafts are private to their author; published posts are public
- Comments with per-comment delete for the comment author or post author
- "My posts" dashboard with counts and quick actions
- Viewer-scoped GraphQL response cache with automatic mutation invalidation
- Responsive editorial design with dark mode, empty/loading/error states, and a 404 page

## Quick start

Requires **Bun 1.4+** (dev watcher, tests, and TypeScript scripts), **Node 24+** (production build/start), and **pnpm 12+**.

```bash
pnpm install
cp server/.env.example server/.env   # optional: sensible local defaults work out of the box
pnpm dev
```

- Web app: <http://localhost:5173>
- GraphQL API + GraphiQL: <http://localhost:4000/graphql>
- Better Auth: <http://localhost:4000/api/auth>
- Health check: <http://localhost:4000/api/health>

On first boot the server creates `server/data/blog.db`, applies the migrations in `server/drizzle/`, and seeds demo content if there are no posts yet. `pnpm dev` runs the API (`bun --watch`) and Vite in parallel.

### Demo accounts

All demo accounts use the password `demo1234`.

| Name       | Email                 | Role in seed data                                                 |
| ---------- | --------------------- | ----------------------------------------------------------------- |
| Maya Chen  | `demo@inkwell.blog`   | Author of 2 posts, one comment; used by the one-click demo button |
| Elias Ward | `elias@inkwell.blog`  | Author of 2 posts, one comment                                    |
| Jon Bell   | `reader@inkwell.blog` | Reader; left 2 comments                                           |

The **Sign in → Try the demo account** button signs in as Maya.

## Scripts

Run from the repository root:

| Script                                | Description                                                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                            | Start API (port 4000) and Vite dev server (port 5173) together                                                   |
| `pnpm dev:server` / `pnpm dev:client` | Start only the API watcher (`bun --watch`) or only Vite                                                          |
| `pnpm build`                          | Build the server (`server/dist`) and type-check/build the client (`client/dist`)                                 |
| `pnpm start`                          | Compile and start the API from `server/dist/main.js`                                                             |
| `pnpm clean`                          | Remove build output from both workspaces                                                                         |
| `pnpm typecheck`                      | Type-check server sources, CLI scripts, tests, and the client                                                    |
| `pnpm test`                           | Run the server and client test suites (`bun test`)                                                               |
| `pnpm lint`                           | Lint server and client with oxlint                                                                               |
| `pnpm format` / `pnpm format:check`   | Format the repository with Prettier / verify formatting                                                          |
| `pnpm check`                          | Run typecheck, lint, format check, tests, and codegen drift check                                                |
| `pnpm codegen`                        | Emit the composed GraphQL SDL, then regenerate server schema/resolver types and client operation types/documents |
| `pnpm codegen:check`                  | Regenerate and fail if committed generated files are stale                                                       |
| `pnpm db:generate`                    | Generate a new Drizzle migration after editing `server/src/db/schema.ts`                                         |
| `pnpm db:migrate`                     | Apply pending migrations                                                                                         |
| `pnpm db:seed`                        | Seed demo content if the posts table is empty                                                                    |
| `pnpm db:studio`                      | Open Drizzle Studio                                                                                              |

To preview a production client build locally: `pnpm build && pnpm --filter client preview`. The preview server reuses the same `/api` and `/graphql` proxy.

## Configuration

### Server (`server/.env`)

| Variable             | Default                                    | Purpose                                                                                         |
| -------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `PORT`               | `4000`                                     | API port                                                                                        |
| `BETTER_AUTH_URL`    | `http://localhost:4000`                    | Public API URL used by Better Auth                                                              |
| `BETTER_AUTH_SECRET` | dev fallback                               | Session signing secret — set a real one in production (`openssl rand -base64 32`)               |
| `CLIENT_ORIGINS`     | localhost/127.0.0.1 on ports 5173 and 4173 | Comma-separated browser origins allowed to call the API (CORS + Better Auth trusted origins)    |
| `DATABASE_FILE`      | `./data/blog.db`                           | SQLite file path, relative to `server/` (or absolute). `DATABASE_URL=file:...` is also accepted |
| `LOG_LEVEL`          | `debug`                                    | Minimum Pino log level: `fatal`, `error`, `warn`, `info`, `debug`, `trace`, or `silent`         |

### Client (`client/.env.local`, optional)

| Variable          | Default                  | Purpose                                                                                          |
| ----------------- | ------------------------ | ------------------------------------------------------------------------------------------------ |
| `VITE_API_TARGET` | `http://localhost:4000`  | Upstream for the Vite dev/preview proxy (`/api`, `/graphql`)                                     |
| `VITE_API_URL`    | `window.location.origin` | Set only when the browser talks to the API cross-origin; must match the server's allowed origins |

In the default setup the browser only talks to the Vite origin and Vite proxies `/api` and `/graphql` to the API, so Better Auth's session cookie stays first-party and works without extra CORS handling. When `VITE_API_URL` is set, the server adds credentialed CORS headers to `/api/auth/*` and GraphQL Yoga adds them to `/graphql` for origins listed in `CLIENT_ORIGINS`.

## Architecture

```
.
├── server/
│   ├── drizzle/                     # generated SQL migrations
│   ├── data/blog.db                 # SQLite database (gitignored, created on boot)
│   ├── schema.graphql               # composed SDL emitted from GraphQL modules (generated)
│   ├── codegen.yml                  # server module schema/resolver codegen (graphql-modules preset)
│   ├── scripts/
│   │   └── emit-schema.ts           # composes modules and prints server/schema.graphql
│   ├── test/                        # bun test suite + in-memory Database/app helpers
│   └── src/
│       ├── main.ts                  # entrypoint: runtime, migrate, seed, listen, shutdown
│       ├── app.ts                   # createApp(): Hono routes + Yoga setup + request logging
│       ├── runtime.ts               # main composition root: database + auth + logger + seed container
│       ├── container.ts             # builds seed/CLI services from the Database port and adapters
│       ├── auth.ts                  # Better Auth factory bound to the active ORM
│       ├── env.ts                   # env parsing with local defaults (incl. LOG_LEVEL)
│       ├── domain/                  # framework-free business core
│       │   ├── errors.ts            # DomainError base + Validation/NotFound/Forbidden/...
│       │   ├── entities/            # User, Post, Comment (invariants, visibility, ownership)
│       │   └── value-objects/       # PostTitle, PostContent, CommentContent, Slug
│       ├── repositories/            # persistence ports + Drizzle adapters
│       │   ├── repositories.ts      # Repositories bundle a Database must provide
│       │   ├── *.repository.ts      # persistence contracts expressed with domain entities
│       │   └── drizzle/             # Drizzle*Repository implementations, BaseDrizzleRepository, row ↔ entity mapping
│       ├── services/                # use-case contracts + default implementations (PostService, CommentService, ...)
│       │   ├── ports.ts             # Clock, IdGenerator, UserRegistrar, Logger contracts
│       │   ├── service-base.ts      # shared side-effect environment + base class for services
│       │   └── seed.service.ts      # idempotent demo content
│       ├── infrastructure/          # adapters for the service and database ports
│       │   ├── system-clock.ts
│       │   ├── crypto-id-generator.ts
│       │   ├── better-auth-user-registrar.ts
│       │   ├── pino-logger.ts       # PinoLogger implements the Logger port
│       │   └── database/
│       │       └── sqlite-database.ts   # SqliteDatabase implements Database
│       ├── graphql/                 # transport layer built with GraphQL Modules
│       │   ├── application.ts       # createGraphQL({ orm, modules }): compose modules, register plugins
│       │   ├── context.ts           # request session + per-request DataLoaders + requireUserId
│       │   ├── loaders.ts           # DataLoader factories for users, post comments, comment counts
│       │   ├── jit.ts               # conditional JIT enablement (skips @defer/@stream operations)
│       │   ├── cache.ts             # viewer-scoped response cache + mutation invalidation
│       │   ├── modules-plugin.ts    # GraphQL Modules lifecycle adapter for incremental delivery
│       │   ├── errors.ts            # DomainError → GraphQLError mask + error code helpers
│       │   └── modules/             # one schema + resolvers module per domain
│       │       ├── index.ts         # composed module list
│       │       ├── schema-types.ts  # generated shared schema + resolver types
│       │       ├── shared/          # @defer directive
│       │       ├── user/            # User type + me query + generated resolvers.ts
│       │       ├── post/            # Post type + post queries/mutations + generated resolvers.ts
│       │       └── comment/         # Comment type + comment mutations + generated resolvers.ts
│       └── db/
│           ├── database.ts          # Database port (lifecycle + repositories)
│           ├── schema.ts            # Drizzle tables + relations
│           ├── index.ts             # SQLite connection helper (WAL, pragmas, migrator)
│           ├── migrate.ts           # CLI entry for migrations
│           └── seed.ts              # CLI entry for seeding
└── client/
    ├── codegen.yml                # client typed-document codegen config
    └── src/
        ├── App.tsx                  # routes
        ├── components/              # header, footer, comments, editor form, covers, cards, dialogs, states
        ├── pages/                   # Home, Post, Editor, Dashboard, SignIn, SignUp, NotFound
        ├── lib/                     # Apollo client, auth actions/client, GraphQL operations + generated.ts (`graphql/`), formatting
        └── styles/                  # design tokens + per-area CSS
```

### Server layers (OOP)

The API follows a layered, dependency-inverted design. Domain code knows nothing about GraphQL, Drizzle, or HTTP; services depend on domain/repository ports and use GraphQL Modules decorators only for constructor DI; adapters stay behind those ports.

| Layer                   | Responsibility                                                                                                                                                            | Key types                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain                  | Business invariants and derived data; no I/O                                                                                                                              | `Post`, `Comment`, `User`, `PostTitle`, `PostContent`, `CommentContent`, `Slug`, `DomainError` subclasses                                             |
| Database port           | Engine-neutral lifecycle + repository provisioning                                                                                                                        | `Database` (`location`, `repositories`, `migrate()`, `close()`)                                                                                       |
| Repositories (ports)    | Persistence contracts expressed in domain entities                                                                                                                        | `PostRepository`, `CommentRepository`, `UserRepository`, `SessionRepository`, `Repositories`                                                          |
| Repositories (adapters) | Drizzle/SQLite queries and row ↔ entity mapping                                                                                                                           | `DrizzlePostRepository`, `DrizzleCommentRepository`, ... extending `BaseDrizzleRepository`                                                            |
| Services                | One class per use-case area; orchestrates repos and domain objects; constructor DI via GraphQL Modules decorators                                                         | `PostService`, `CommentService`, `UserService`, `SeedService`                                                                                         |
| Infrastructure          | Adapters for side effects and engines                                                                                                                                     | `SqliteDatabase`, `SystemClock`, `CryptoIdGenerator`, `BetterAuthUserRegistrar`, `PinoLogger`                                                         |
| Runtime                 | Composition root; the only module choosing concrete infrastructure                                                                                                        | `createRuntime()`                                                                                                                                     |
| GraphQL                 | GraphQL Modules: per-domain SDL + plain resolver maps + class providers; Envelop `useLogger` + `useErrorHandler` + `useDataLoader` + `useGraphQlJit` + `useResponseCache` | `sharedModule`, `userModule`, `postModule`, `commentModule`, `GraphQLLoaders`, `shouldUseGraphQLJit`, `createGraphQLResponseCache`, `createGraphQL()` |

- **Value objects validate themselves.** `new PostTitle(raw)`, `new PostContent(raw)` and friends trim and enforce length limits (3–120 title, 20–50,000 content, 1–2,000 comment) by throwing `ValidationError`. An instance is always valid, so services never repeat checks. `PostContent` also derives `excerpt`, `wordCount`, and `readingTime`; `Slug` owns slug generation and suffixing.
- **Entities own behaviour.** `Post` decides who can see a draft (`isVisibleTo`), who owns it (`isAuthoredBy`), and how edits affect publishing (`applyUpdate`: first publish sets `publishedAt`, unpublishing clears it, re-publishing keeps the original date). `Comment.canBeDeletedBy` encodes the author-or-post-owner rule. `User.emailFor` hides emails from everyone but the owner.
- **Repositories hide persistence.** Services call `posts.create(post)` / `posts.update(post)` with entities; `DrizzlePostRepository` maps columns in both directions. Swapping SQLite for Postgres, or injecting in-memory repositories in tests, means writing new classes that implement the same interfaces — no service or resolver changes.
- **A `Database` port hides the engine.** `SqliteDatabase` owns the better-sqlite3 connection, runs migrations, closes the connection, and exposes the repository adapters it built. `createContainer(database, options)` receives that port for seeding, CLI scripts, and service unit tests, so Drizzle and better-sqlite3 stay behind `infrastructure/database/`, `repositories/drizzle/`, and `auth.ts`. The port deliberately does not try to abstract SQL into a generic query API — that would erase Drizzle's type safety. It abstracts the seams that matter: lifecycle, migrations, and which repository implementations exist.
- **Dependency injection through constructors.** Services receive their repository ports plus a `ServiceEnvironment` (which bundles `Clock`, `IdGenerator`, and `Logger`) as constructor parameters. GraphQL modules bind those dependencies as class providers and GraphQL Modules resolves each constructor parameter from emitted decorator metadata, so class tokens need no explicit `@Inject`; `createContainer(database, options)` builds the parallel object graph for seeding, CLI commands, and service unit tests, and `createRuntime()` selects the concrete `Database`, auth adapter, and `PinoLogger`. `options` accepts substitute repositories/adapters/loggers for container-based tests, while GraphQL tests override module providers with `mockModule`.
- **Granular error types.** `ValidationError`, `UnauthenticatedError`, `ForbiddenError`, `NotFoundError`, and `InternalError` extend `DomainError` and carry their GraphQL error code. Resolvers let domain errors propagate without per-resolver wrappers; `graphql/errors.ts` supplies Yoga's custom `maskedErrors.maskError`, which unwraps `DomainError` into a client-visible `GraphQLError` with `extensions.code` while delegating all other errors to Yoga's default masking. Throwing a typed error from any entity, service, or adapter therefore produces a consistent response without exposing unexpected failures.
- **Structured logging through a port.** Services depend on the small `Logger` contract in `services/ports.ts`; `PinoLogger` is the infrastructure adapter that emits newline-delimited JSON. `sharedModule` registers `{ provide: Logger, useClass: PinoLogger }`, and `createGraphQL()` resolves that provider for the Envelop `useLogger` plugin (re-exported by `graphql-yoga`) and `useErrorHandler` so service and GraphQL execution logs share one logger. `app.ts` logs HTTP requests and session resolution with the runtime logger from `createRuntime()`, which also supplies startup/shutdown and seeding logs. Both paths use the same Pino configuration (`LOG_LEVEL`, default `debug`); Yoga's built-in logger is disabled. Tests override `sharedModule`'s providers with a captured logger. Pass `createRuntime({ logger })` to substitute a runtime logger.
- **GraphQL Modules composes the transport layer.** Each domain has a `graphql-modules` module with its own SDL, plain resolver map, and class providers: `postModule` binds `PostRepository → DrizzlePostRepository` and `PostService → DefaultPostService`; `commentModule` binds `CommentRepository → DrizzleCommentRepository` and `CommentService → DefaultCommentService`; `userModule` binds `UserRepository → DrizzleUserRepository` and `UserService`; and `sharedModule` owns `@defer` plus `Clock → SystemClock`, `IdGenerator → CryptoIdGenerator`, `Logger → PinoLogger`, and `ServiceEnvironment` (a global class provider that injects those shared ports for services). Providers use `useClass`, never `useValue` for classes. `@Injectable` metadata uses the bundled `reflect-metadata` shim, and `experimentalDecorators` + `emitDecoratorMetadata` in `server/tsconfig.json` emit constructor parameter types that both Bun (dev/tests/scripts) and `tsc` (production build) preserve, so GraphQL Modules resolves class-token parameters automatically without explicit `@Inject`. Only `InjectionToken` parameters need explicit injection: the Drizzle repository adapters keep `@Inject(DrizzleSqlite)` because `orm` is a token value whose metadata erases to `Object`. `DrizzlePostRepository`, `DefaultCommentService`, `UserService`, `ServiceEnvironment`, and the shared adapters are `@Injectable({ global: true })` so sibling modules and the application-level DataLoaders/plugins can resolve the same singleton through GraphQL Modules' global provider map. `createGraphQL({ orm, modules })` supplies only the runtime's raw Drizzle handle as `{ provide: DrizzleSqlite, useValue: orm }` (an actual value, not a class provider) and lets GraphQL Modules eagerly instantiate every singleton provider so a missing binding fails startup. Resolvers read request context (`session`, DataLoaders) and domain services via `context.injector.get(...)`, and never import the container or infrastructure directly. Tests pass `mockModule` overrides in `modules` to substitute in-memory repositories and fixed clock/id/logger values. `createGraphQL()` hands the application to `useGraphQLModulesWithLifecycle` (a small Envelop plugin in `graphql/modules-plugin.ts`), which registers the schema and manages operation-scoped injectors. Unlike `@envelop/graphql-modules@10`, it keeps the operation context alive until a `@defer`/`@stream` incremental stream finishes, so deferred resolvers still see the session and request loaders. Yoga keeps HTTP, validation, GraphiQL, and multipart delivery.
- **Request-scoped batching with DataLoader.** `createGraphQL()` registers `@envelop/dataloader`'s `useDataLoader` for `users`, `commentsByPost`, and `commentCountByPost`. Each request builds fresh loaders and extends the Envelop/Yoga context before execution, so `Post.author`, `Post.comments`, `Post.commentCount`, `Comment.author`, and `me` read `context.users`, `context.commentsByPost`, and `context.commentCountByPost` instead of doing per-row lookups. Loaders delegate to batched use cases and repository methods (`UserService.getByIds` with `inArray`; `CommentService.listByPosts` / `countByPosts` with `inArray` + `groupBy`), cache within the operation, and return results in key order. Missing authors still surface the same `NOT_FOUND` error and message.
- **JIT compilation with `@defer` preserved.** `createGraphQL()` registers `@envelop/graphql-jit`'s `useGraphQlJit`, which compiles query documents with `graphql-jit` and attaches a fast `stringify` serializer that Yoga uses for the response. Because `graphql-jit` ignores `@defer`/`@stream` and would flatten an incremental operation into one response, `enableIf` calls `shouldUseGraphQLJit` (`graphql/jit.ts`) to inspect the document and skip JIT whenever those directives are present; those requests stay on GraphQL 17's incremental executor, while normal queries and mutations use the JIT path. The plugin is registered before `useGraphQLModulesWithLifecycle` so the operation controller and `AsyncLocalStorage` frame still wrap the JIT executor and injectors, sessions, and loaders stay available. Compilation failures are logged through Pino, and each request logs its JIT selection at `debug`.
- **Viewer-scoped response cache with mutation invalidation.** `createGraphQLResponseCache` (`graphql/cache.ts`) owns one process-wide in-memory LRU cache (`@envelop/response-cache`, max 1,000 entries) and registers `useResponseCache` after the lifecycle plugin so it wraps the final executor. Cache keys include the operation document, operation name, variables and the signed-in user id (`context.session?.user.id ?? null`), giving anonymous and each authenticated viewer independent entries so `me.email`, `myPosts`, drafts and `viewerIsAuthor` never leak across sessions. Successful results live for `RESPONSE_CACHE_TTL_MS` (5 minutes); responses with errors are never cached, and introspection stays uncached through the plugin's default schema-coordinate TTL. `includeExtensionMetadata` exposes `extensions.responseCache` (`hit`, `didCache`, `ttl`, `invalidatedEntities`) for debugging. A companion plugin invalidates affected entity typenames after mutations (`createPost`/`updatePost` → `Post`; comment and delete mutations → `Post` + `Comment`) in addition to the plugin's automatic selected-entity invalidation, covering list membership changes and boolean-returning deletes that a mutation result cannot describe; invalidations log at `debug`. For `@defer` operations the plugin merges and caches the completed result, and a small sanitizer strips the cache's injected tracking fields from outgoing incremental patches. The store is in-memory and per process — horizontal scaling needs a shared `Cache` implementation or longer-lived invalidation strategy.

**Adding a feature** (for example, tags) touches one file per layer:

1. Add value-object/entity behaviour in `domain/`.
2. Add methods to the repository port and its Drizzle adapter (`repositories/`).
3. Add use cases to the service (`services/`) and decorate the class with `@Injectable`; constructor class tokens resolve from decorator metadata (use `@Inject(Token)` only for `InjectionToken` values).
4. Add a GraphQL module (`graphql/modules/<name>/`) with SDL, thin resolver map, and its own repository/service `useClass` providers; list it in `graphql/modules/index.ts` and add the service to `Container` only if CLI/seed code also needs it.
5. Add a client operation to `client/src/lib/graphql/operations.graphql`, then run `pnpm codegen` and `pnpm check`.

No layer needs to know how the others are implemented.

### Changing the database

The dependency direction is `GraphQL modules → Services → repository + Database ports ← adapters`. To move from SQLite to another engine (say PostgreSQL):

1. Add that engine's Drizzle schema (or mapper) and migration files; keep the domain entities and value objects untouched.
2. Write repository adapters implementing the existing interfaces (`PostRepository`, `CommentRepository`, `UserRepository`, `SessionRepository`), usually extending Drizzle with that engine's driver.
3. Add a `PostgresDatabase` class implementing `Database`: open the pool, expose the repository bundle, run migrations in `migrate()`, and end the pool in `close()`.
4. Build the matching auth adapter (`drizzleAdapter(orm, { provider: "pg", schema })`) and select both in `runtime.ts`: construct the new database, pass it into `createContainer`, and wire the registrar to the new auth instance.
5. Swap the `useClass` repository adapters in `postModule`/`commentModule`/`userModule` (and the ORM token supplied to `createGraphQL`) for the new engine's adapters.
6. Point `db/migrate.ts` at the same runtime (it already goes through `createRuntime()` → `database.migrate()`).

Nothing in `domain/`, `services/`, resolvers, `app.ts`, `main.ts`, or the client changes.

### Testing

Server and client tests use Bun's test runner (`bun test`, via `pnpm test`); test files import the `node:test` API for TypeScript compatibility. Bun 1.4+ is required for dev, tests, and TypeScript scripts, while the compiled production build and `pnpm start` stay on Node 24. `server/test/helpers/in-memory-database.ts` implements the entire `Database` port in memory, and `createTestHarness()` in `server/test/helpers/test-app.ts` builds the Hono/Yoga app with a fake auth session, fixed clock/ids, captured logger, and GraphQL Modules `mockModule` overrides for the repository and port providers. `postGraphQL()` sends requests through `app.request()` without opening a port or SQLite connection, so tests run fast and deterministically. Use the same helpers to cover new resolvers, services, or routes.

### Request flow

1. A single Hono app served by `@hono/node-server` handles every request: `/api/health` returns JSON, `/api/auth/*` goes to `auth.handler`, `/graphql` goes to GraphQL Yoga, and everything else is 404. Middleware logs each request at `debug` when it arrives and at `info`/`warn`/`error` with status and duration when it completes.
2. Yoga builds a context from `auth.api.getSession({ headers })` (logged at `debug` with the resolved user id); Envelop's `useDataLoader` plugins extend that context with fresh request-scoped loaders (`users`, `commentsByPost`, `commentCountByPost`) backed by the module-provided singleton services resolved from the GraphQL application injector. Before execution, `useResponseCache` looks up a viewer-scoped key: a hit returns the cached result (with `extensions.responseCache`) without invoking resolvers, mutations or JIT. On a miss, `useGraphQlJit` swaps in the compiled `graphql-jit` executor for non-incremental operations; if the document uses `@defer` or `@stream`, GraphQL 17's incremental executor stays in place. Execution then enters GraphQL Modules, which creates an operation-scoped injector per module; each resolver map reads services via `context.injector.get(...)` and request state (`session` + loaders) from `context`, calls `requireUserId(...)` for protected operations, and lets domain errors propagate to Yoga's `maskError` hook. Successful query results are stored for the viewer, and mutations clear affected entity types. The operation context stays alive through `@defer` incremental delivery, so deferred comment resolvers reuse the same request loaders and viewer session; after completion the merged result is cached and served as a regular JSON response on subsequent hits.
3. Services load or build domain entities, enforce authorization through entity methods, and persist through repository interfaces; they emit `debug` logs for reads and writes. The Drizzle adapters are the only code that writes SQL.
4. Better Auth uses the Drizzle adapter over the same SQLite database, so sessions and blog data share one file and one migration history. Seeding runs through `SeedService`, which registers demo authors via the `UserRegistrar` adapter and creates posts/comments as entities.
5. Apollo Client sends cookies (`credentials: "include"`) and handles the `multipart/mixed` incremental response used by the `... @defer(label: "comments")` fragment on `Post`.
6. `client/src/lib/auth-actions.ts` wraps sign-in/sign-up/sign-out and calls `apolloClient.clearStore()` after successful identity changes so viewer-specific fields (`myPosts`, `viewerIsAuthor`, `viewerCanDelete`) are refetched for the new identity.

### GraphQL operations

Queries: `posts`, `myPosts`, `post(slug)`, `me`. Mutations: `createPost`, `updatePost`, `deletePost`, `addComment`, `deleteComment`. Errors carry stable codes: `BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, and `INTERNAL_SERVER_ERROR`.

### GraphQL codegen

Run `pnpm codegen` after changing a module's SDL/resolvers or a client operation:

1. `server/scripts/emit-schema.ts` composes `graphqlModules` with an inert `DrizzleSqlite` handle (GraphQL Modules eagerly instantiates class providers while composing) and writes the combined SDL to `server/schema.graphql` without opening the database.
2. Server codegen (`server/codegen.yml`) reads the module SDL files through the `graphql-modules` preset and runs `typescript-resolvers`. It writes `server/src/graphql/modules/schema-types.ts` (shared schema types, resolver argument/context types, and resolver types mapped to the `Post`, `Comment`, and `User` domain entities with `ResolverContext` as the context) plus a generated `resolvers.ts` per module exposing that module's scoped `Resolvers` interface. Each module's resolver map is checked with `satisfies Resolvers`, so callback parent, argument, context, and return types are inferred from the generated schema types instead of being annotated by hand.
3. Client codegen (`client/codegen.yml`) reads the same SDL and the source documents in `client/src/lib/graphql/operations.graphql`, writing `client/src/lib/graphql/generated.ts`: operation result/variable types, input types, and `TypedDocumentNode` constants (`PostsDocument`, `PostBySlugDocument`, ...). Pages import the typed documents from `lib/graphql` and let Apollo hooks infer data and variables from them.

The emitted `server/schema.graphql`, `server/src/graphql/modules/schema-types.ts`, the per-module generated `resolvers.ts` files, and `client/src/lib/graphql/generated.ts` are checked in so builds and type-checks work without running codegen first. `pnpm codegen:check` (also part of `pnpm check`) reruns codegen and fails when any generated file is stale.

## Resetting the demo

Stop the server, delete the database, and start again — migrations and seed run automatically:

```bash
rm -rf server/data
pnpm --filter server start
```

## Production notes

- Set a strong `BETTER_AUTH_SECRET`, a real `BETTER_AUTH_URL`, and exact `CLIENT_ORIGINS`. Set `LOG_LEVEL=info` (or higher) to reduce log volume; logs are structured JSON ready for collection by a log aggregator.
- Serve the client from `client/dist` behind HTTPS. If the API lives on another origin, set `VITE_API_URL` at build time and include both origins in `CLIENT_ORIGINS`; otherwise serve both under one origin with a reverse proxy for `/api` and `/graphql`.
- Better Auth sets the session cookie as `HttpOnly` + `SameSite=Lax`; if you need cross-site cookies in production, configure `advanced.crossSubDomainCookies` / `SameSite=None; Secure` in `server/src/auth.ts` and use HTTPS for both origins.
- The GraphQL response cache is in-memory and per process with a 5-minute TTL and mutation invalidation. If you run multiple API instances, swap `createInMemoryCache` in `server/src/graphql/cache.ts` for a shared `Cache` adapter (such as Redis) or accept per-instance invalidation within the TTL.
- SQLite in WAL mode fits a single API process; if you scale horizontally, see [Changing the database](#changing-the-database) — add a `Database` implementation and repository adapters for Postgres or MySQL without touching services or resolvers.
