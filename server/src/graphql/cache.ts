import {
  createInMemoryCache,
  useResponseCache,
  type Cache,
} from "@envelop/response-cache";
import { Kind, OperationTypeNode, getOperationAST, type DocumentNode } from "graphql";
import type { Plugin } from "graphql-yoga";
import type { Logger } from "../services/ports.ts";
import type { GraphQLContext } from "./context.ts";

/** Maximum lifetime of a cached GraphQL response before it must be rebuilt. */
export const RESPONSE_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Mutations invalidate whole entity types, not only the entities selected in
 * their result. List queries can gain or lose items without containing the
 * changed entity, and boolean-returning deletes contain no entity at all, so
 * typename-wide invalidation is the safe default for this small schema.
 */
const MUTATION_INVALIDATED_TYPES: Readonly<Record<string, readonly string[]>> = {
  createPost: ["Post"],
  updatePost: ["Post"],
  deletePost: ["Post", "Comment"],
  addComment: ["Post", "Comment"],
  deleteComment: ["Post", "Comment"],
};

export interface GraphQLResponseCache {
  readonly cache: Cache;
  readonly plugins: Plugin[];
}

function collectMutationFieldNames(
  document: DocumentNode,
  operationName: string | null | undefined,
): string[] {
  const operation = getOperationAST(document, operationName);
  if (!operation || operation.operation !== OperationTypeNode.MUTATION) return [];

  const fragments = new Map(
    document.definitions
      .filter((definition) => definition.kind === Kind.FRAGMENT_DEFINITION)
      .map((fragment) => [fragment.name.value, fragment]),
  );
  const fields = new Set<string>();
  const visitedFragments = new Set<string>();

  const visitSelections = (
    selectionSet: NonNullable<typeof operation.selectionSet>,
  ): void => {
    for (const selection of selectionSet.selections) {
      if (selection.kind === Kind.FIELD) {
        fields.add(selection.name.value);
      } else if (selection.kind === Kind.INLINE_FRAGMENT) {
        visitSelections(selection.selectionSet);
      } else if (selection.kind === Kind.FRAGMENT_SPREAD) {
        const name = selection.name.value;
        if (visitedFragments.has(name)) continue;
        visitedFragments.add(name);
        const fragment = fragments.get(name);
        if (fragment) visitSelections(fragment.selectionSet);
      }
    }
  };

  visitSelections(operation.selectionSet);
  return [...fields];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAsyncIterable(value: unknown): value is AsyncIterable<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    Symbol.asyncIterator in value &&
    typeof (value as { [Symbol.asyncIterator]?: unknown })[
      Symbol.asyncIterator
    ] === "function"
  );
}

const CACHE_METADATA_KEYS = new Set([
  "__responseCacheTypeName",
  "__responseCacheId",
]);

function stripCacheMetadata(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripCacheMetadata);
  }
  if (!isRecord(value)) return value;

  const cleaned: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (CACHE_METADATA_KEYS.has(key)) continue;
    cleaned[key] = stripCacheMetadata(nested);
  }
  return cleaned;
}

/**
 * The response cache injects `__responseCacheTypeName` / `__responseCacheId`
 * into the document so it can track entities. For incremental results on
 * GraphQL 17 those fields can land in a deferred patch without a sibling
 * `__typename`, bypassing the plugin's own cleanup. Strip them from every
 * outgoing incremental payload (the merged cache entry is already clean).
 */
function sanitizeIncrementalPayload(payload: unknown): unknown {
  if (!isRecord(payload)) return payload;

  const cleaned = { ...payload };
  if ("data" in payload) {
    cleaned.data = stripCacheMetadata(payload.data);
  }
  if (Array.isArray(payload.incremental)) {
    cleaned.incremental = payload.incremental.map((entry) => {
      if (!isRecord(entry)) return entry;
      const cleanedEntry = { ...entry };
      if ("data" in entry) {
        cleanedEntry.data = stripCacheMetadata(entry.data);
      }
      if ("items" in entry) {
        cleanedEntry.items = stripCacheMetadata(entry.items);
      }
      return cleanedEntry;
    });
  }
  return cleaned;
}

function createIncrementalMetadataSanitizerPlugin(): Plugin {
  return {
    onExecute() {
      return {
        onExecuteDone({ result }) {
          if (!isAsyncIterable(result)) return;
          return {
            onNext(payload) {
              payload.setResult(
                sanitizeIncrementalPayload(
                  payload.result,
                ) as typeof payload.result,
              );
            },
          };
        },
      };
    },
  };
}

function createInvalidationPlugin(cache: Cache, logger: Logger): Plugin {
  return {
    onExecute({ args }) {
      const mutationFields = collectMutationFieldNames(
        args.document,
        args.operationName,
      );
      if (mutationFields.length === 0) return;

      return {
        async onExecuteDone({ result }) {
          if (!("data" in result) || result.data == null) return;

          const typenames = new Set<string>();
          for (const field of mutationFields) {
            for (const typename of MUTATION_INVALIDATED_TYPES[field] ?? []) {
              typenames.add(typename);
            }
          }
          if (typenames.size === 0) return;

          const entities = [...typenames].map((typename) => ({ typename }));
          await cache.invalidate(entities);
          logger.debug("Invalidated GraphQL response cache", {
            mutationFields,
            typenames: [...typenames],
          });
        },
      };
    },
  };
}

/**
 * Create the process-wide in-memory response cache and its Envelop plugins.
 * Cache keys include the viewer id so private fields (`me.email`,
 * `viewerIsAuthor`, drafts in `myPosts`) never leak between sessions; anonymous
 * and each authenticated user get independent entries. Successful results are
 * cached for `RESPONSE_CACHE_TTL_MS`, and mutations invalidate affected entity
 * types so list membership, counts and deletes do not leave stale responses.
 */
export function createGraphQLResponseCache(logger: Logger): GraphQLResponseCache {
  const cache = createInMemoryCache({ max: 1000 });

  const responseCachePlugin = useResponseCache<GraphQLContext>({
    cache,
    ttl: RESPONSE_CACHE_TTL_MS,
    session: (context) => context.session?.user.id ?? null,
    includeExtensionMetadata: true,
    // Errors are logged by useErrorHandler; never cache them and avoid the
    // package's standalone logger warning.
    shouldCacheResult: ({ result }) => !result.errors?.length,
  }) as unknown as Plugin;

  return {
    cache,
    plugins: [
      responseCachePlugin,
      createInvalidationPlugin(cache, logger),
      createIncrementalMetadataSanitizerPlugin(),
    ],
  };
}
