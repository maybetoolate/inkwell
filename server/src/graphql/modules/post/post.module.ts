import { createModule, gql } from "graphql-modules";
import { DrizzlePostRepository } from "../../../repositories/drizzle/drizzle-post.repository.ts";
import { PostRepository } from "../../../repositories/post.repository.ts";
import {
  DefaultPostService,
  PostService,
} from "../../../services/post.service.ts";
import { requireUserId } from "../../context.ts";
import type { Resolvers } from "./resolvers.ts";

const typeDefs = gql`
  type Post {
    id: ID!
    slug: String!
    title: String!
    excerpt: String!
    content: String!
    published: Boolean!
    publishedAt: String
    createdAt: String!
    updatedAt: String!
    readingTime: Int!
    author: User!
    comments: [Comment!]!
    commentCount: Int!
    viewerIsAuthor: Boolean!
  }

  input CreatePostInput {
    title: String!
    content: String!
    published: Boolean = false
  }

  input UpdatePostInput {
    title: String
    content: String
    published: Boolean
  }

  extend type Query {
    "Published posts, newest first."
    posts: [Post!]!
    "Every post owned by the signed-in user, including drafts."
    myPosts: [Post!]!
    "A published post, or one of your own drafts. Returns null when not visible."
    post(slug: String!): Post
  }

  type Mutation {
    createPost(input: CreatePostInput!): Post!
    updatePost(id: ID!, input: UpdatePostInput!): Post!
    deletePost(id: ID!): Boolean!
  }
`;

const resolvers = {
  Query: {
    posts: (_parent, _args, context) =>
      context.injector.get(PostService).listPublished(),

    myPosts: (_parent, _args, context) =>
      context.injector
        .get(PostService)
        .listByAuthor(requireUserId(context)),

    post: (_parent, args, context) =>
      context.injector
        .get(PostService)
        .getVisibleBySlug(args.slug, context.session?.user.id),
  },

  Mutation: {
    createPost: (_parent, args, context) =>
      context.injector.get(PostService).create(requireUserId(context), {
        title: args.input.title,
        content: args.input.content,
        published: args.input.published,
      }),

    updatePost: (_parent, args, context) =>
      context.injector.get(PostService).update(requireUserId(context), args.id, {
        title: args.input.title,
        content: args.input.content,
        published: args.input.published,
      }),

    deletePost: (_parent, args, context) =>
      context.injector.get(PostService).delete(requireUserId(context), args.id),
  },

  Post: {
    title: (post) => post.title.toString(),
    slug: (post) => post.slug.toString(),
    content: (post) => post.content.toString(),
    excerpt: (post) => post.excerpt,
    readingTime: (post) => post.readingTime,
    publishedAt: (post) => post.publishedAt?.toISOString() ?? null,
    createdAt: (post) => post.createdAt.toISOString(),
    updatedAt: (post) => post.updatedAt.toISOString(),
    author: (post, _args, context) => context.users.load(post.authorId),
    comments: (post, _args, context) =>
      context.commentsByPost.load(post.id),
    commentCount: (post, _args, context) =>
      context.commentCountByPost.load(post.id),
    viewerIsAuthor: (post, _args, context) =>
      post.isAuthoredBy(context.session?.user.id),
  },
} satisfies Resolvers;

export const postModule = createModule({
  id: "posts",
  typeDefs,
  resolvers,
  providers: [
    { provide: PostRepository, useClass: DrizzlePostRepository },
    { provide: PostService, useClass: DefaultPostService },
  ],
});
