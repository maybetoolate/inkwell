import { GraphQLError } from "graphql";
import { maskError, type MaskError } from "graphql-yoga";
import { DomainError } from "../domain/errors.ts";

/**
 * Find the domain error wrapped by GraphQL execution, if present. Resolver
 * failures may be wrapped more than once (GraphQL execution plus a DataLoader
 * or other boundary).
 */
export function findDomainError(error: unknown): DomainError | undefined {
  const seen = new Set<unknown>();
  let current: unknown = error;

  while (current !== null && typeof current === "object" && !seen.has(current)) {
    seen.add(current);

    if (current instanceof DomainError) return current;

    if (current instanceof GraphQLError) {
      current = current.originalError ?? current.cause;
      continue;
    }

    if (current instanceof Error && current.cause !== undefined) {
      current = current.cause;
      continue;
    }

    break;
  }

  return undefined;
}

/** Return the stable GraphQL error code carried by an error, if any. */
export function graphqlErrorCode(error: unknown): string | null {
  const domainError = findDomainError(error);
  if (domainError) return domainError.code;

  if (error instanceof GraphQLError) {
    const code = error.extensions?.code;
    return typeof code === "string" ? code : null;
  }

  return null;
}

/**
 * Yoga's `maskedErrors.maskError` hook: translate a `DomainError` into a
 * client-visible `GraphQLError` with a stable `extensions.code`, and delegate
 * everything else to Yoga's default masking so unexpected failures stay
 * hidden. Handling errors here keeps resolver bodies free of try/catch
 * wrappers.
 */
export const maskGraphQLError: MaskError = (error, message, isDev) => {
  const domainError = findDomainError(error);
  if (!domainError) return maskError(error, message, isDev);

  const wrapped = error instanceof GraphQLError ? error : undefined;
  return new GraphQLError(domainError.message, {
    nodes: wrapped?.nodes,
    source: wrapped?.source,
    positions: wrapped?.positions,
    path: wrapped?.path,
    extensions: { code: domainError.code },
  });
};
