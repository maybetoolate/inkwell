import { createModule, gql } from "graphql-modules";
import { DrizzleUserRepository } from "../../../repositories/drizzle/drizzle-user.repository.ts";
import { UserRepository } from "../../../repositories/user.repository.ts";
import { UserService } from "../../../services/user.service.ts";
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

const resolvers = {
  Query: {
    me: (_parent, _args, context) => {
      const userId = context.session?.user.id;
      return userId ? context.users.load(userId) : null;
    },
  },

  User: {
    email: (user, _args, context) => user.emailFor(context.session?.user.id),
    createdAt: (user) => user.createdAt.toISOString(),
  },
} satisfies Resolvers;

export const userModule = createModule({
  id: "users",
  typeDefs,
  resolvers,
  providers: [
    { provide: UserRepository, useClass: DrizzleUserRepository },
    { provide: UserService, useClass: UserService },
  ],
});
