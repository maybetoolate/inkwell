import { createModule, gql } from "graphql-modules";

/**
 * Cross-cutting schema features that do not belong to a domain module.
 * `@defer` is used by the client to stream post comments after the article.
 */
export const sharedModule = createModule({
  id: "shared",
  typeDefs: gql`
    directive @defer(if: Boolean! = true, label: String) on FRAGMENT_SPREAD | INLINE_FRAGMENT
  `,
});
