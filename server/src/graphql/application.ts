import "reflect-metadata";
import { useErrorHandler, useLogger, type Plugin } from "graphql-yoga";
import { useDataLoader } from "@envelop/dataloader";
import { useGraphQlJit } from "@envelop/graphql-jit";
import { createApplication, type Application, type Module } from "graphql-modules";
import type { SqliteOrm } from "../db/index.ts";
import { DrizzleSqlite } from "../infrastructure/database/drizzle-sqlite.token.ts";
import { CommentService } from "../services/comment.service.ts";
import { Logger } from "../services/ports.ts";
import { UserService } from "../services/user.service.ts";
import { createGraphQLResponseCache } from "./cache.ts";
import { graphqlErrorCode } from "./errors.ts";
import {
  createCommentCountByPostLoader,
  createCommentsByPostLoader,
  createUserLoader,
} from "./loaders.ts";
import { graphqlModules } from "./modules/index.ts";
import { shouldUseGraphQLJit } from "./jit.ts";
import { useGraphQLModulesWithLifecycle } from "./modules-plugin.ts";

export interface GraphQLRuntime {
  readonly application: Application;
  readonly plugins: Plugin[];
}

export interface GraphQLOptions {
  /** Runtime-owned Drizzle handle; omit it when every repository provider is overridden. */
  orm?: SqliteOrm | undefined;
  /** Override the composed modules, e.g. with graphql-modules' `mockModule` in tests. */
  modules?: Module[] | undefined;
}

interface ExecutionLogArgs {
  operationName?: string | null | undefined;
  variableValues?: Record<string, unknown> | null | undefined;
}

interface ExecutionLogPayload {
  args?: ExecutionLogArgs | undefined;
}

function asExecutionLogPayload(value: unknown): ExecutionLogPayload {
  return typeof value === "object" && value !== null ? (value as ExecutionLogPayload) : {};
}

function createExecutionLogFn(logger: Logger): typeof console.log {
  return (message, payload) => {
    const event = typeof message === "string" ? message : String(message);
    const { args } = asExecutionLogPayload(payload);
    const operationName = args?.operationName ?? null;
    const hasVariables = Boolean(
      args?.variableValues && Object.keys(args.variableValues).length > 0,
    );

    if (event === "execute-start" || event === "subscribe-start") {
      logger.debug(
        event === "execute-start" ? "GraphQL execution started" : "GraphQL subscription started",
        { operationName, hasVariables },
      );
      return;
    }

    if (event === "execute-end" || event === "subscribe-end") {
      logger.debug(
        event === "execute-end" ? "GraphQL execution completed" : "GraphQL subscription completed",
        { operationName },
      );
      return;
    }

    logger.debug("GraphQL execution event", { event });
  };
}

/**
 * Compose every GraphQL module. Each domain module owns its repository and
 * service class providers (`useClass`), and `sharedModule` owns the shared
 * clock/id/logger port bindings. The application only supplies the raw Drizzle
 * connection as a value token; test overrides replace module providers with
 * `mockModule`. GraphQL Modules instantiates every singleton provider while
 * composing the application, so a missing or miswired dependency fails boot.
 *
 * `useLogger` emits execution start/end events through Pino, `useErrorHandler`
 * logs errors across parse/validation/context/execution phases, and each
 * `useDataLoader` creates a fresh DataLoader per request before execution so
 * repeated author/comment lookups batch and cache within one operation.
 * `useGraphQlJit` replaces execution with graphql-jit for regular queries and
 * mutations (skipping `@defer`/`@stream` operations), and
 * `useGraphQLModulesWithLifecycle` registers the composed schema and keeps
 * operation-scoped injectors alive through incremental delivery. Plugin order
 * matters: JIT is installed before the lifecycle plugin so the operation
 * controller and ALS frame wrap the JIT executor, and `useResponseCache` comes
 * after both so it can wrap the final executor. The response cache keys entries
 * by operation, variables and viewer session, caches successful results for a
 * bounded TTL, and invalidates affected entity types after mutations.
 * Resolvers throw `DomainError`s directly; `app.ts` passes `maskGraphQLError` to
 * Yoga's `maskedErrors` hook so expected business errors keep their message and
 * `extensions.code` while unexpected errors stay masked. To add a feature, add a
 * `createModule` with its own SDL, providers and resolvers, then list it in
 * `graphql/modules/index.ts`.
 */
export function createGraphQL(options: GraphQLOptions = {}): GraphQLRuntime {
  const { orm, modules = graphqlModules } = options;
  const application = createApplication({
    modules,
    providers: orm ? [{ provide: DrizzleSqlite, useValue: orm }] : [],
  });

  const logger = application.injector.get(Logger);
  const comments = application.injector.get(CommentService);
  const users = application.injector.get(UserService);

  return {
    application,
    plugins: [
      // The Envelop plugins' generic contexts are narrower than Yoga's runtime context.
      useLogger({
        logFn: createExecutionLogFn(logger),
        skipIntrospection: true,
      }) as unknown as Plugin,
      useErrorHandler(({ errors, phase }) => {
        logger.warn("GraphQL operation failed", {
          phase,
          errors: errors.map((error) => ({
            message: error.message,
            code: graphqlErrorCode(error),
          })),
        });
      }) as unknown as Plugin,
      useDataLoader("users", () => createUserLoader(users)) as unknown as Plugin,
      useDataLoader("commentsByPost", () =>
        createCommentsByPostLoader(comments),
      ) as unknown as Plugin,
      useDataLoader("commentCountByPost", () =>
        createCommentCountByPostLoader(comments),
      ) as unknown as Plugin,
      // Must come before the GraphQL Modules lifecycle plugin so the operation
      // controller and ALS frame wrap the JIT executor too.
      useGraphQlJit(
        {},
        {
          enableIf: (args) => {
            const enabled = shouldUseGraphQLJit(args);
            logger.debug("GraphQL JIT selection", {
              enabled,
              operationName: args.operationName ?? null,
            });
            return enabled;
          },
          onError: (result) => {
            logger.warn("GraphQL JIT compilation failed", {
              errors: result.errors?.map((error) => ({ message: error.message })) ?? [],
            });
          },
        },
      ) as unknown as Plugin,
      useGraphQLModulesWithLifecycle(application),
      ...createGraphQLResponseCache(logger).plugins,
    ],
  };
}
