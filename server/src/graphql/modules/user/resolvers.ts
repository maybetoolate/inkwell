import type * as Types from "../schema-types.ts";
import type * as gm from "graphql-modules";
interface DefinedFields {
  User: 'id' | 'name' | 'image' | 'email' | 'createdAt';
  Query: 'me';
};

export type User = Pick<Types.User, DefinedFields['User']>;
export type Query = Pick<Types.Query, DefinedFields['Query']>;

export type UserResolvers = Pick<Types.UserResolvers, DefinedFields['User']>;
export type QueryResolvers = Required<Pick<Types.QueryResolvers, DefinedFields['Query']>>;

export interface Resolvers {
  User?: UserResolvers;
  Query: QueryResolvers;
};

export interface MiddlewareMap {
  '*'?: {
    '*'?: gm.Middleware[];
  };
  User?: {
    '*'?: gm.Middleware[];
    id?: gm.Middleware[];
    name?: gm.Middleware[];
    image?: gm.Middleware[];
    email?: gm.Middleware[];
    createdAt?: gm.Middleware[];
  };
  Query?: {
    '*'?: gm.Middleware[];
    me?: gm.Middleware[];
  };
};