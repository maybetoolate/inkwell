import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import type { Incremental } from "@apollo/client/incremental";
import { GraphQL17Alpha9Handler } from "@apollo/client/incremental";
import type { ApolloLink } from "@apollo/client/link";
import { API_URL } from "./api";

// Apollo Client 4.3's `Incremental.Handler` declares `streamInfo?: StreamInfoTrie`,
// but `GraphQL17Alpha9Handler`'s request exposes `streamInfo: StreamInfoTrie | undefined`.
// Under `exactOptionalPropertyTypes` those are incompatible, so wrap the handler's
// request and forward the stream-info getter without changing runtime behavior.
function createIncrementalHandler(handler: GraphQL17Alpha9Handler) {
  return {
    documentTransform: handler.documentTransform,
    isIncrementalResult: (result: ApolloLink.Result) => handler.isIncrementalResult(result),
    prepareRequest: (request: ApolloLink.Request) => handler.prepareRequest(request),
    extractErrors: (result: ApolloLink.Result) => handler.extractErrors(result),
    startRequest<TData extends Record<string, unknown>>(options: Incremental.StartRequestOptions) {
      const request = handler.startRequest<TData>(options);
      const wrapped: Incremental.IncrementalRequest<GraphQL17Alpha9Handler.Chunk<TData>, TData> = {
        get hasNext() {
          return request.hasNext;
        },
        set hasNext(value) {
          request.hasNext = value;
        },
        get tracksPending() {
          return request.tracksPending;
        },
        set tracksPending(value) {
          request.tracksPending = value;
        },
        markStreamedPendingForTruncation: () => request.markStreamedPendingForTruncation(),
        isDeferPending: (path?: Incremental.Path, label?: string) =>
          path === undefined ? request.isDeferPending() : request.isDeferPending(path, label),
        handle: (cacheData, chunk) => request.handle(cacheData, chunk),
      };
      // The optional `streamInfo` property cannot be typed with an explicit `undefined`
      // in the wrapper's object literal, so attach the handler's live getter afterward.
      Object.defineProperty(wrapped, "streamInfo", {
        get: () => request.streamInfo,
      });
      return wrapped;
    },
  };
}

export const apolloClient = new ApolloClient({
  link: new HttpLink({
    uri: API_URL ? `${API_URL}/graphql` : "/graphql",
    credentials: "include",
  }),
  cache: new InMemoryCache(),
  incrementalHandler: createIncrementalHandler(new GraphQL17Alpha9Handler()),
});
