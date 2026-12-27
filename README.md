# Inkwell

A small editorial demo blog — read slowly, write often. Inkwell pairs a **Better Auth** email/password setup backed by **Drizzle ORM + SQLite** with a **GraphQL Yoga + GraphQL Modules** API and a polished **React 19 + Apollo Client 4** frontend that streams comments with `@defer`.

## Stack

| Layer   | Tools                                                                                                                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API     | Hono 5 on `@hono/node-server`, GraphQL Yoga 6, GraphQL Modules 4, Envelop `useDataLoader` + `useGraphQlJit` + `useResponseCache`, GraphQL 17 (with incremental delivery), Node 24 native TypeScript |
| Auth    | Better Auth 1.7 (`emailAndPassword`, 7-day cookie sessions) via `drizzleAdapter`                                                                                                                    |
| Data    | SQLite (`better-sqlite3`), Drizzle ORM, drizzle-kit migrations                                                                                                                                      |
| Logging | Pino 10 structured JSON logs behind a `Logger` port (`LOG_LEVEL`, default `debug`)                                                                                                                  |
| Web     | React 19, Vite 8, Apollo Client 4 (`GraphQL17Alpha9Handler`), React Router 7, Better Auth React client                                                                                              |
| Codegen | GraphQL Code Generator 8 (`typescript`, `typescript-resolvers`, `typescript-operations`, `typed-document-node`, `graphql-modules` preset)                                                           |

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

Requires **Node 24+** and **pnpm 12+**.

```bash
pnpm install
cp server/.env.example server/.env   # optional: sensible local defaults work out of the box
pnpm dev
```

- Web app: <http://localhost:5173>
- GraphQL API + GraphiQL: <http://localhost:4000/graphql>
- Better Auth: <http://localhost:4000/api/auth>
- Health check: <http://localhost:4000/api/health>

On first boot the server creates `server/data/blog.db`, applies the migrations in `server/drizzle/`, and seeds demo content if there are no posts yet. `pnpm dev` runs the API (`node --watch`) and Vite in parallel.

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

| Script             | Description                                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`         | Start API (port 4000) and Vite dev server (port 5173) together                                                   |
| `pnpm build`       | Type-check and build the client into `client/dist`                                                               |
| `pnpm typecheck`   | Type-check server and client                                                                                     |
| `pnpm codegen`     | Emit the composed GraphQL SDL, then regenerate server schema/resolver types and client operation types/documents |
| `pnpm lint`        | Lint the client with oxlint                                                                                      |
| `pnpm db:generate` | Generate a new Drizzle migration after editing `server/src/db/schema.ts`                                         |
| `pnpm db:migrate`  | Apply pending migrations                                                                                         |
| `pnpm db:seed`     | Seed demo content if the posts table is empty                                                                    |
| `pnpm db:studio`   | Open Drizzle Studio                                                                                              |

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
│   │   ├── dev.mjs                  # compiles with tsc --watch and runs node --watch
│   │   └── emit-schema.ts           # composes modules and prints server/schema.graphql
│   └── src/
│       ├── app.ts                   # Hono HTTP server + Yoga setup + request logging
│       ├── runtime.ts               # main composition root: database + auth + logger + container
│       ├── container.ts             # builds services from the Database port and adapters
│       ├── auth.ts                  # Better Auth factory bound to the active ORM
│       ├── env.ts                   # env parsing with local defaults (incl. LOG_LEVEL)
│       ├── domain/                  # framework-free business core
│       │   ├── errors.ts            # DomainError base + Validation/NotFound/Forbidden/...
│       │   ├── entities/            # User, Post, Comment (invariants, visibility, ownership)
│       │   └── value-objects/       # PostTitle, PostContent, CommentContent, Slug
│       ├── repositories/            # persistence ports (abstract classes / interfaces) + Drizzle adapters
│       │   ├── repositories.ts      # Repositories bundle a Database must provide
│       │   ├── *.repository.ts      # ports services depend on (abstract classes when used as DI tokens)
│       │   └── drizzle/             # Drizzle*Repository implementations, BaseDrizzleRepository, row ↔ entity mapping
│       ├── services/                # use-case contracts + default implementations (PostService, CommentService, ...)
│       │   ├── ports.ts             # Clock, IdGenerator, UserRegistrar, Logger contracts (abstract classes for DI tokens)
│       │   └── seed.service.ts      # idempotent demo content
│       ├── infrastructure/          # adapters for the service and database ports
│       │   ├── system-clock.ts
│       │   ├── crypto-id-generator.ts
│       │   ├── better-auth-user-registrar.ts
│       │   ├── pino-logger.ts       # PinoLogger implements the Logger port
│       │   └── database/
│       │       ├── sqlite-database.ts   # SqliteDatabase implements Database
│       │       └── drizzle-sqlite.token.ts  # DrizzleSqlite token for the ORM handle
│       ├── graphql/                 # transport layer built with GraphQL Modules
│       │   ├── application.ts       # createGraphQL(container, orm): compose modules, bind providers, register plugins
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
        ├── components/              # header, footer, covers, cards, dialogs, states
        ├── pages/                   # Home, Post, Editor, Dashboard, SignIn, SignUp, NotFound
        ├── lib/                     # Apollo client, auth client, GraphQL operations + generated.ts (`graphql/`), formatting
        └── styles/                  # design tokens + per-area CSS
```

### Server layers (OOP)

The API follows a layered, dependency-inverted design. Each layer only depends on the one below it, and inner layers know nothing about GraphQL, Drizzle, or HTTP.

| Layer                   | Responsibility                                                                                                                                                | Key types                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain                  | Business invariants and derived data; no I/O                                                                                                                  | `Post`, `Comment`, `User`, `PostTitle`, `PostContent`, `CommentContent`, `Slug`, `DomainError` subclasses                                             |
| Database port           | Engine-neutral lifecycle + repository provisioning                                                                                                            | `Database` (`location`, `repositories`, `migrate()`, `close()`)                                                                                       |
| Repositories (ports)    | Persistence contracts expressed in domain entities                                                                                                            | `PostRepository`, `CommentRepository`, `UserRepository`, `SessionRepository`, `Repositories`                                                          |
| Repositories (adapters) | Drizzle/SQLite queries and row ↔ entity mapping                                                                                                               | `DrizzlePostRepository`, `DrizzleCommentRepository`, ... extending `BaseDrizzleRepository`                                                            |
| Services                | One class per use-case area; orchestrates repos and domain objects                                                                                            | `PostService`, `CommentService`, `UserService`, `SeedService`                                                                                         |
| Infrastructure          | Adapters for side effects and engines                                                                                                                         | `SqliteDatabase`, `SystemClock`, `CryptoIdGenerator`, `BetterAuthUserRegistrar`, `PinoLogger`                                                         |
| Runtime                 | Composition root; the only module choosing concrete infrastructure                                                                                            | `createRuntime()`                                                                                                                                     |
| GraphQL                 | GraphQL Modules: per-domain SDL + DI-wired resolver classes; Envelop `useLogger` + `useErrorHandler` + `useDataLoader` + `useGraphQlJit` + `useResponseCache` | `sharedModule`, `userModule`, `postModule`, `commentModule`, `GraphQLLoaders`, `shouldUseGraphQLJit`, `createGraphQLResponseCache`, `createGraphQL()` |

- **Value objects validate themselves.** `new PostTitle(raw)`, `new PostContent(raw)` and friends trim and enforce length limits (3–120 title, 20–50,000 content, 1–2,000 comment) by throwing `ValidationError`. An instance is always valid, so services never repeat checks. `PostContent` also derives `excerpt`, `wordCount`, and `readingTime`; `Slug` owns slug generation and suffixing.
- **Entities own behaviour.** `Post` decides who can see a draft (`isVisibleTo`), who owns it (`isAuthoredBy`), and how edits affect publishing (`applyUpdate`: first publish sets `publishedAt`, unpublishing clears it, re-publishing keeps the original date). `Comment.canBeDeletedBy` encodes the author-or-post-owner rule. `User.emailFor` hides emails from everyone but the owner.
- **Repositories hide persistence.** Services call `posts.create(post)` / `posts.update(post)` with entities; `DrizzlePostRepository` maps columns in both directions. Swapping SQLite for Postgres, or injecting in-memory repositories in tests, means writing new classes that implement the same interfaces — no service or resolver changes.
- **A `Database` port hides the engine.** `SqliteDatabase` owns the better-sqlite3 connection, runs migrations, closes the connection, and exposes the repository adapters it built. `createContainer(database, options)` receives that port, so nothing outside `infrastructure/database/` and `runtime.ts` imports Drizzle or better-sqlite3 for application work (only `auth.ts` needs the ORM to configure Better Auth). The port deliberately does not try to abstract SQL into a generic query API — that would erase Drizzle's type safety. It abstracts the seams that matter: lifecycle, migrations, and which repository implementations exist.
- **Dependency injection through constructors.** Services receive their collaborators (`PostRepository`, `Clock`, `IdGenerator`, `Logger`) as constructor parameters. `createContainer(database, options)` builds the object graph and `createRuntime()` selects the concrete `Database`, auth adapter, and `PinoLogger`; `options` accepts substitute repositories/adapters/loggers for tests.
- **Granular error types.** `ValidationError`, `UnauthenticatedError`, `ForbiddenError`, `NotFoundError`, and `InternalError` extend `DomainError` and carry their GraphQL error code. Resolvers let domain errors propagate without per-resolver wrappers; `graphql/errors.ts` supplies Yoga's custom `maskedErrors.maskError`, which unwraps `DomainError` into a client-visible `GraphQLError` with `extensions.code` while delegating all other errors to Yoga's default masking. Throwing a typed error from any entity, service, or adapter therefore produces a consistent response without exposing unexpected failures.
- **Structured logging through a port.** Services depend on the small `Logger` contract in `services/ports.ts`; `PinoLogger` is the infrastructure adapter that emits newline-delimited JSON. `createRuntime()` injects it into every service, `app.ts` logs HTTP requests and session resolution, and `createGraphQL()` registers Envelop's `useLogger` plugin (re-exported by `graphql-yoga`) for execution start/end events plus `useErrorHandler` to log GraphQL errors across parse, validation, context, and execution phases with their `extensions.code`. Both route through the same `Logger`. Yoga's built-in logger is disabled so all server logs share the Pino configuration (`LOG_LEVEL`, default `debug`). Pass `createRuntime({ logger })` to substitute a test logger.
- **GraphQL Modules DI composes the transport layer.** Each domain has a `graphql-modules` module with its own SDL and resolvers, while `shared` owns the `@defer` directive. `postModule` owns its persistence and service bindings (`{ provide: PostRepository, useClass: DrizzlePostRepository }`, `{ provide: PostService, useClass: DefaultPostService }`), and `commentModule` owns its own (`{ provide: CommentRepository, useClass: DrizzleCommentRepository }`, `{ provide: CommentService, useClass: DefaultCommentService }`), so each module owns its domain tokens and sibling modules cannot resolve them unless explicitly global. `DefaultPostService` / `DefaultCommentService` are `@Injectable()` classes whose constructors receive the abstract `PostRepository`, `CommentRepository`, `Clock`, `IdGenerator`, and `Logger` classes positionally: no `@Inject` is needed for class tokens because graphql-modules reads constructor parameter types from `design:paramtypes` metadata (`emitDecoratorMetadata`) via `reflect-metadata`. Since `DefaultCommentService` also needs `PostRepository`, the Drizzle repository adapters are `@Injectable({ global: true })`, putting their bindings in graphql-modules' global provider map so any module injector resolves the instance from its owning module. `createGraphQL(container, orm)` binds the runtime's raw Drizzle SQLite handle directly as `{ provide: DrizzleSqlite, useValue: orm }` and adds application-level class providers for the shared side-effect ports (`Clock` → `SystemClock`, `IdGenerator` → `CryptoIdGenerator`, `Logger` → `PinoLogger`), resolving critical providers eagerly at boot so a missing binding fails startup. The Drizzle repository adapters receive the handle with `@Inject(DrizzleSqlite)`; `createRuntime()` owns the connection's lifecycle. Module injectors inherit these application providers. The posts module uses a plain resolver map that reads `context.injector.get(PostService)` and request context (`session`, DataLoaders) directly; the comment and user modules use an operation-scoped resolver class whose factory provider injects the `CommentService` class token and GraphQL Modules' built-in `CONTEXT` token, with the thin resolver map resolving that instance from `context.injector`. Resolvers never import the container or infrastructure. Class providers rely on `experimentalDecorators`, `emitDecoratorMetadata`, and the `reflect-metadata` shim, so the server compiles with `tsc` (`dev` runs `tsc --watch` with `node --watch dist/app.js`) instead of a metadata-stripping transpiler like tsx. `createGraphQL()` hands the application to `useGraphQLModulesWithLifecycle` (a small Envelop plugin in `graphql/modules-plugin.ts`), which registers the schema and manages operation-scoped injectors. Unlike `@envelop/graphql-modules@10`, it keeps the operation context alive until a `@defer`/`@stream` incremental stream finishes, so deferred resolvers still see the session and request loaders. Yoga keeps HTTP, validation, GraphiQL, and multipart delivery.
- **Request-scoped batching with DataLoader.** `createGraphQL()` registers `@envelop/dataloader`'s `useDataLoader` for `users`, `commentsByPost`, and `commentCountByPost`. Each request builds fresh loaders and extends the Envelop/Yoga context before execution, so `Post.author`, `Post.comments`, `Post.commentCount`, `Comment.author`, and `me` read `context.users`, `context.commentsByPost`, and `context.commentCountByPost` instead of doing per-row lookups. Loaders delegate to batched use cases and repository methods (`UserService.getByIds` with `inArray`; `CommentService.listByPosts` / `countByPosts` with `inArray` + `groupBy`), cache within the operation, and return results in key order. Missing authors still surface the same `NOT_FOUND` error and message.
- **JIT compilation with `@defer` preserved.** `createGraphQL()` registers `@envelop/graphql-jit`'s `useGraphQlJit`, which compiles query documents with `graphql-jit` and attaches a fast `stringify` serializer that Yoga uses for the response. Because `graphql-jit` ignores `@defer`/`@stream` and would flatten an incremental operation into one response, `enableIf` calls `shouldUseGraphQLJit` (`graphql/jit.ts`) to inspect the document and skip JIT whenever those directives are present; those requests stay on GraphQL 17's incremental executor, while normal queries and mutations use the JIT path. The plugin is registered before `useGraphQLModulesWithLifecycle` so the operation controller and `AsyncLocalStorage` frame still wrap the JIT executor and injectors, sessions, and loaders stay available. Compilation failures are logged through Pino, and each request logs its JIT selection at `debug`.
- **Viewer-scoped response cache with mutation invalidation.** `createGraphQLResponseCache` (`graphql/cache.ts`) owns one process-wide in-memory LRU cache (`@envelop/response-cache`, max 1,000 entries) and registers `useResponseCache` after the lifecycle plugin so it wraps the final executor. Cache keys include the operation document, operation name, variables and the signed-in user id (`context.session?.user.id ?? null`), giving anonymous and each authenticated viewer independent entries so `me.email`, `myPosts`, drafts and `viewerIsAuthor` never leak across sessions. Successful results live for `RESPONSE_CACHE_TTL_MS` (5 minutes); responses with errors are never cached, and introspection stays uncached through the plugin's default schema-coordinate TTL. `includeExtensionMetadata` exposes `extensions.responseCache` (`hit`, `didCache`, `ttl`, `invalidatedEntities`) for debugging. A companion plugin invalidates affected entity typenames after mutations (`createPost`/`updatePost` → `Post`; comment and delete mutations → `Post` + `Comment`) in addition to the plugin's automatic selected-entity invalidation, covering list membership changes and boolean-returning deletes that a mutation result cannot describe; invalidations log at `debug`. For `@defer` operations the plugin merges and caches the completed result, and a small sanitizer strips the cache's injected tracking fields from outgoing incremental patches. The store is in-memory and per process — horizontal scaling needs a shared `Cache` implementation or longer-lived invalidation strategy.

**Adding a feature** (for example, tags) touches one file per layer: value object/entity behaviour in `domain/`, a method on the repository interface plus its Drizzle adapter, a use case in the service, and a module in `graphql/modules/` (SDL + thin resolvers) registered in `graphql/application.ts` (plus a token if it needs a new service). No layer needs to know how the others are implemented.

### Changing the database

The dependency direction is `GraphQL modules → Services → repository + Database ports ← adapters`. To move from SQLite to another engine (say PostgreSQL):

1. Add that engine's Drizzle schema (or mapper) and migration files; keep the domain entities and value objects untouched.
2. Write repository adapters implementing the existing interfaces (`PostRepository`, `CommentRepository`, `UserRepository`, `SessionRepository`), usually extending Drizzle with that engine's driver.
3. Add a `PostgresDatabase` class implementing `Database`: open the pool, expose the repository bundle, run migrations in `migrate()`, and end the pool in `close()`.
4. Build the matching auth adapter (`drizzleAdapter(orm, { provider: "pg", schema })`) and select both in `runtime.ts`: construct the new database, pass it into `createContainer`, and wire the registrar to the new auth instance.
5. Point `db/migrate.ts` at the same runtime (it already goes through `createRuntime()` → `database.migrate()`).

Nothing in `domain/`, `services/`, `container.ts`, `graphql/`, `app.ts`, or the client changes. For tests, skip all of the above and pass a `Database` fake or `ContainerOptions.repositories` overrides to `createContainer`.

### Request flow

1. A single Hono app served by `@hono/node-server` handles every request: `/api/health` returns JSON, `/api/auth/*` goes to `auth.handler`, `/graphql` goes to GraphQL Yoga, and everything else is 404. Middleware logs each request at `debug` when it arrives and at `info`/`warn`/`error` with status and duration when it completes.
2. Yoga builds a context from `auth.api.getSession({ headers })` (logged at `debug` with the resolved user id); Envelop's `useDataLoader` plugins extend that context with fresh request-scoped loaders (`users`, `commentsByPost`, `commentCountByPost`). Before execution, `useResponseCache` looks up a viewer-scoped key: a hit returns the cached result (with `extensions.responseCache`) without invoking resolvers, mutations or JIT. On a miss, `useGraphQlJit` swaps in the compiled `graphql-jit` executor for non-incremental operations; if the document uses `@defer` or `@stream`, GraphQL 17's incremental executor stays in place. Execution then enters GraphQL Modules, which creates an operation-scoped injector per module; each resolver class receives the injected services and `CONTEXT` (session + loaders), calls `requireUserId(...)` for protected operations, and lets domain errors propagate to Yoga's `maskError` hook. Successful query results are stored for the viewer, and mutations clear affected entity types. The operation context stays alive through `@defer` incremental delivery, so deferred comment resolvers reuse the same request loaders and viewer session; after completion the merged result is cached and served as a regular JSON response on subsequent hits.
3. Services load or build domain entities, enforce authorization through entity methods, and persist through repository interfaces; they emit `debug` logs for reads and writes. The Drizzle adapters are the only code that writes SQL.
4. Better Auth uses the Drizzle adapter over the same SQLite database, so sessions and blog data share one file and one migration history. Seeding runs through `SeedService`, which registers demo authors via the `UserRegistrar` adapter and creates posts/comments as entities.
5. Apollo Client sends cookies (`credentials: "include"`) and handles the `multipart/mixed` incremental response used by the `... @defer(label: "comments")` fragment on `Post`.
6. After sign-in/sign-out the client calls `apolloClient.clearStore()` so viewer-specific fields (`myPosts`, `viewerIsAuthor`, `viewerCanDelete`) are refetched for the new identity.

### GraphQL operations

Queries: `posts`, `myPosts`, `post(slug)`, `me`. Mutations: `createPost`, `updatePost`, `deletePost`, `addComment`, `deleteComment`. Errors carry stable codes: `BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, and `INTERNAL_SERVER_ERROR`.

### GraphQL codegen

Run `pnpm codegen` after changing a module's SDL/resolvers or a client operation:

1. `server/scripts/emit-schema.ts` composes `graphqlModules` and writes the combined SDL to `server/schema.graphql` without opening the database.
2. Server codegen (`server/codegen.yml`) reads the module SDL files through the `graphql-modules` preset and runs `typescript-resolvers`. It writes `server/src/graphql/modules/schema-types.ts` (shared schema types, resolver argument/context types, and resolver types mapped to the `Post`, `Comment`, and `User` domain entities with `ResolverContext` as the context) plus a generated `resolvers.ts` per module exposing that module's scoped `Resolvers` interface. Each module's resolver map is checked with `satisfies Resolvers`, so callback parent, argument, context, and return types are inferred from the generated schema types instead of being annotated by hand.
3. Client codegen (`client/codegen.yml`) reads the same SDL and the source documents in `client/src/lib/graphql/operations.graphql`, writing `client/src/lib/graphql/generated.ts`: operation result/variable types, input types, and `TypedDocumentNode` constants (`PostsDocument`, `PostBySlugDocument`, ...). Pages import the typed documents from `lib/graphql` and let Apollo hooks infer data and variables from them.

The emitted `server/schema.graphql`, `server/src/graphql/modules/schema-types.ts`, the per-module generated `resolvers.ts` files, and `client/src/lib/graphql/generated.ts` are checked in so builds and type-checks work without running codegen first.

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
