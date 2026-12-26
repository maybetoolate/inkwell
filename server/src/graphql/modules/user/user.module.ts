import { CONTEXT, Scope, createModule, gql, type Provider } from "graphql-modules";
import type { GraphQLContext } from "../../context.ts";
import type { ResolversParentTypes } from "../schema-types.ts";
import type { Resolvers } from "./resolvers.ts";

const typeDefs = gql`
  type User {
    id: ID!
    name: String!
    image: String
    "Only visible when you are viewing your own account."
    email: String
    createdAt: String!
  }

  type Query {
    me: User
  }
`;

class UserResolvers {
  private readonly context: GraphQLContext;

  constructor(context: GraphQLContext) {
    this.context = context;
  }

  me() {
    if (!this.context.session) return null;
    const userId = this.context.session.user.id;
    return this.context.users.load(userId);
  }

  email(parent: ResolversParentTypes["User"]) {
    return parent.emailFor(this.context.session?.user.id);
  }

  createdAt(parent: ResolversParentTypes["User"]) {
    return parent.createdAt.toISOString();
  }
}

const providers: Provider[] = [
  {
    provide: UserResolvers,
    scope: Scope.Operation,
    deps: [CONTEXT],
    useFactory: (context: GraphQLContext) => new UserResolvers(context),
  },
];

const resolvers = {
  Query: {
    me: (_parent, _args, context) =>
      context.injector.get(UserResolvers).me(),
  },

  User: {
    email: (parent, _args, context) =>
      context.injector.get(UserResolvers).email(parent),
    createdAt: (parent, _args, context) =>
      context.injector.get(UserResolvers).createdAt(parent),
  },
} satisfies Resolvers;

export const userModule = createModule({
  id: "users",
  typeDefs,
  providers,
  resolvers,
});
