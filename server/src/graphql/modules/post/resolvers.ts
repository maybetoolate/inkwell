import type * as Types from "../schema-types.ts";
import type * as gm from "graphql-modules";
interface DefinedFields {
  Post: 'id' | 'slug' | 'title' | 'excerpt' | 'content' | 'published' | 'publishedAt' | 'createdAt' | 'updatedAt' | 'readingTime' | 'author' | 'comments' | 'commentCount' | 'viewerIsAuthor';
  Query: 'posts' | 'myPosts' | 'post';
  Mutation: 'createPost' | 'updatePost' | 'deletePost';
};

interface DefinedInputFields {
  CreatePostInput: 'title' | 'content' | 'published';
  UpdatePostInput: 'title' | 'content' | 'published';
};

export type Post = Pick<Types.Post, DefinedFields['Post']>;
export type User = Types.User;
export type Comment = Types.Comment;
export type CreatePostInput = Pick<Types.CreatePostInput, DefinedInputFields['CreatePostInput']>;
export type UpdatePostInput = Pick<Types.UpdatePostInput, DefinedInputFields['UpdatePostInput']>;
export type Query = Pick<Types.Query, DefinedFields['Query']>;
export type Mutation = Pick<Types.Mutation, DefinedFields['Mutation']>;

export type PostResolvers = Pick<Types.PostResolvers, DefinedFields['Post']>;
export type QueryResolvers = Required<Pick<Types.QueryResolvers, DefinedFields['Query']>>;
export type MutationResolvers = Required<Pick<Types.MutationResolvers, DefinedFields['Mutation']>>;

export interface Resolvers {
  Post?: PostResolvers;
  Query: QueryResolvers;
  Mutation: MutationResolvers;
};

export interface MiddlewareMap {
  '*'?: {
    '*'?: gm.Middleware[];
  };
  Post?: {
    '*'?: gm.Middleware[];
    id?: gm.Middleware[];
    slug?: gm.Middleware[];
    title?: gm.Middleware[];
    excerpt?: gm.Middleware[];
    content?: gm.Middleware[];
    published?: gm.Middleware[];
    publishedAt?: gm.Middleware[];
    createdAt?: gm.Middleware[];
    updatedAt?: gm.Middleware[];
    readingTime?: gm.Middleware[];
    author?: gm.Middleware[];
    comments?: gm.Middleware[];
    commentCount?: gm.Middleware[];
    viewerIsAuthor?: gm.Middleware[];
  };
  Query?: {
    '*'?: gm.Middleware[];
    posts?: gm.Middleware[];
    myPosts?: gm.Middleware[];
    post?: gm.Middleware[];
  };
  Mutation?: {
    '*'?: gm.Middleware[];
    createPost?: gm.Middleware[];
    updatePost?: gm.Middleware[];
    deletePost?: gm.Middleware[];
  };
};