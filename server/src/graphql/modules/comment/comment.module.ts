import { CONTEXT, Scope, createModule, gql, type Provider } from "graphql-modules";
import { CommentRepository } from "../../../repositories/comment.repository.ts";
import { DrizzleCommentRepository } from "../../../repositories/drizzle/drizzle-comment.repository.ts";
import { CommentService, DefaultCommentService } from "../../../services/comment.service.ts";
import { requireUserId, type GraphQLContext } from "../../context.ts";
import type {
  MutationAddCommentArgs,
  MutationDeleteCommentArgs,
  ResolversParentTypes,
} from "../schema-types.ts";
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

class CommentResolvers {
  private readonly commentService: CommentService;
  private readonly context: GraphQLContext;

  constructor(comments: CommentService, context: GraphQLContext) {
    this.commentService = comments;
    this.context = context;
  }

  addComment(args: MutationAddCommentArgs) {
    return this.commentService.add(
      requireUserId(this.context),
      args.postId,
      args.content,
    );
  }

  deleteComment(args: MutationDeleteCommentArgs) {
    return this.commentService.delete(requireUserId(this.context), args.id);
  }

  content(comment: ResolversParentTypes["Comment"]) {
    return comment.content.toString();
  }

  createdAt(comment: ResolversParentTypes["Comment"]) {
    return comment.createdAt.toISOString();
  }

  author(comment: ResolversParentTypes["Comment"]) {
    return this.context.users.load(comment.authorId);
  }

  viewerCanDelete(comment: ResolversParentTypes["Comment"]) {
    const viewer = this.context.session?.user;
    if (!viewer) return false;
    return this.commentService.canDelete(viewer.id, comment);
  }
}

const providers: Provider[] = [
  {
    provide: CommentResolvers,
    scope: Scope.Operation,
    deps: [CommentService, CONTEXT],
    useFactory: (comments: CommentService, context: GraphQLContext) =>
      new CommentResolvers(comments, context),
  },
];

const resolvers = {
  Mutation: {
    addComment: (_parent, args, context) =>
      context.injector.get(CommentResolvers).addComment(args),

    deleteComment: (_parent, args, context) =>
      context.injector.get(CommentResolvers).deleteComment(args),
  },

  Comment: {
    content: (comment, _args, context) =>
      context.injector.get(CommentResolvers).content(comment),
    createdAt: (comment, _args, context) =>
      context.injector.get(CommentResolvers).createdAt(comment),
    author: (comment, _args, context) =>
      context.injector.get(CommentResolvers).author(comment),
    viewerCanDelete: (comment, _args, context) =>
      context.injector.get(CommentResolvers).viewerCanDelete(comment),
  },
} satisfies Resolvers;

export const commentModule = createModule({
  id: "comments",
  typeDefs,
  providers: [
    { provide: CommentRepository, useClass: DrizzleCommentRepository },
    { provide: CommentService, useClass: DefaultCommentService },
    ...providers,
  ],
  resolvers,
});
