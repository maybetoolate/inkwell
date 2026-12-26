import type { AuthSession } from "../auth.ts";
import { UnauthenticatedError } from "../domain/errors.ts";
import type { GraphQLLoaders } from "./loaders.ts";

/** Request-level values Yoga places in the GraphQL context. */
export interface RequestContext {
  session: AuthSession | null;
}

/** Context after `useDataLoader` has injected the request-scoped loaders. */
export interface GraphQLContext extends RequestContext, GraphQLLoaders {}

declare global {
  namespace GraphQLModules {
    /** Makes the session and request-scoped DataLoaders visible to modules. */
    interface GlobalContext extends GraphQLContext {}
  }
}

/** Context passed to module resolvers (request values, loaders, injector). */
export type ResolverContext = GraphQLModules.Context;

/** Return the signed-in user id, or raise an authentication error. */
export function requireUserId(context: RequestContext | GraphQLContext): string {
  if (!context.session) throw new UnauthenticatedError();
  return context.session.user.id;
}
