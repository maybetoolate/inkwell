import { BREAK, visit, type ExecutionArgs } from "graphql";

const INCREMENTAL_DIRECTIVES = new Set(["defer", "stream"]);

/**
 * `graphql-jit` compiles a query to one non-incremental result and ignores
 * `@defer`/`@stream`. Keep GraphQL 17's incremental executor in charge for
 * those operations so Yoga can still stream multipart payloads.
 */
export function shouldUseGraphQLJit(args: ExecutionArgs): boolean {
  let incremental = false;

  visit(args.document, {
    Directive(node) {
      if (INCREMENTAL_DIRECTIVES.has(node.name.value)) {
        incremental = true;
        return BREAK;
      }
      return undefined;
    },
  });

  return !incremental;
}
