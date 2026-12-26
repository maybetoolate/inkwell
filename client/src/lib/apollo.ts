import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import { GraphQL17Alpha9Handler } from "@apollo/client/incremental";
import { API_URL } from "./api";

export const apolloClient = new ApolloClient({
  link: new HttpLink({
    uri: API_URL ? `${API_URL}/graphql` : "/graphql",
    credentials: "include",
  }),
  cache: new InMemoryCache(),
  incrementalHandler: new GraphQL17Alpha9Handler(),
});
