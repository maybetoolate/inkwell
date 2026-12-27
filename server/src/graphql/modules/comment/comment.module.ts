import { createModule, gql } from "graphql-modules";
import { CommentService } from "../../../services/comment.service.ts";
import { requireUserId } from "../../context.ts";
import type { Resolvers } from "./resolvers.ts";

const typeDefs = gql`
  type Comment {
    id: ID!
    content: String!
    createdAt: String!
    author: User!
    viewerCanDelete: Boolean!
  }

  extend type Mutation {
    addComment(postId: ID!, content: String!): Comment!
    deleteComment(id: ID!): Boolean!
  }
`;

const resolvers = {
  Mutation: {
    addComment: (_parent, args, context) =>
      context.injector.get(CommentService).add(requireUserId(context), args.postId, args.content),

    deleteComment: (_parent, args, context) =>
      context.injector.get(CommentService).delete(requireUserId(context), args.id),
  },

  Comment: {
    content: (comment) => comment.content.toString(),
    createdAt: (comment) => comment.createdAt.toISOString(),
    author: (comment, _args, context) => context.users.load(comment.authorId),
    viewerCanDelete: (comment, _args, context) => {
      const viewer = context.session?.user;
      if (!viewer) return false;
      return context.injector.get(CommentService).canDelete(viewer.id, comment);
    },
  },
} satisfies Resolvers;

export const commentModule = createModule({
  id: "comments",
  typeDefs,
  resolvers,
});
