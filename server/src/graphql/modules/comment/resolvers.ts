import type * as Types from "../schema-types.ts";
import type * as gm from "graphql-modules";
interface DefinedFields {
  Comment: 'id' | 'content' | 'createdAt' | 'author' | 'viewerCanDelete';
  Mutation: 'addComment' | 'deleteComment';
};

export type Comment = Pick<Types.Comment, DefinedFields['Comment']>;
export type User = Types.User;
export type Mutation = Pick<Types.Mutation, DefinedFields['Mutation']>;

export type CommentResolvers = Pick<Types.CommentResolvers, DefinedFields['Comment']>;
export type MutationResolvers = Required<Pick<Types.MutationResolvers, DefinedFields['Mutation']>>;

export interface Resolvers {
  Comment?: CommentResolvers;
  Mutation: MutationResolvers;
};

export interface MiddlewareMap {
  '*'?: {
    '*'?: gm.Middleware[];
  };
  Comment?: {
    '*'?: gm.Middleware[];
    id?: gm.Middleware[];
    content?: gm.Middleware[];
    createdAt?: gm.Middleware[];
    author?: gm.Middleware[];
    viewerCanDelete?: gm.Middleware[];
  };
  Mutation?: {
    '*'?: gm.Middleware[];
    addComment?: gm.Middleware[];
    deleteComment?: gm.Middleware[];
  };
};