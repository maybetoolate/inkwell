import assert from "node:assert/strict";
import test from "node:test";
import { Post } from "../src/domain/entities/post.ts";
import { PostContent } from "../src/domain/value-objects/post-content.ts";
import { PostTitle } from "../src/domain/value-objects/post-title.ts";
import { Slug } from "../src/domain/value-objects/slug.ts";
import {
  createTestHarness,
  createTestUser,
  postGraphQL,
  TEST_USER,
} from "./helpers/test-app.ts";

const content =
  "A short essay about small tools, long-lived software, and paying attention to ordinary mornings.";

test("health endpoint and unknown routes respond without starting a server", async () => {
  const { app } = createTestHarness();

  const health = await app.request("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, service: "inkwell-api" });

  const missing = await app.request("/nope");
  assert.equal(missing.status, 404);
});

test("GraphQL resolvers use container services, overrides, and logging", async () => {
  const { app, database, logs } = createTestHarness();

  const result = await postGraphQL<{
    createPost: { id: string; slug: string; title: string; published: boolean };
  }>(app, {
    query: `mutation Create($input: CreatePostInput!) {
      createPost(input: $input) { id slug title published }
    }`,
    variables: { input: { title: "Container-owned services", content } },
    authenticated: true,
  });

  assert.equal(result.errors, undefined);
  assert.deepEqual(result.data?.createPost, {
    id: "generated-1",
    slug: "container-owned-services",
    title: "Container-owned services",
    published: false,
  });
  assert.equal(database.storedPosts().length, 1);
  assert.ok(
    logs.some(
      (entry) =>
        entry.level === "debug" &&
        entry.message === "Created post" &&
        entry.fields?.postId === "generated-1",
    ),
    "the container logger should receive service logs",
  );
});

test("published posts resolve authors through container-backed loaders", async () => {
  const { app, database } = createTestHarness();
  database.insertUser(createTestUser());
  const publishedAt = new Date("2026-01-02T09:00:00.000Z");
  database.insertPost(
    new Post({
      id: "post-1",
      authorId: TEST_USER.id,
      title: new PostTitle("Field notes"),
      slug: Slug.fromTitle("Field notes"),
      content: new PostContent(content),
      published: true,
      publishedAt,
      createdAt: publishedAt,
      updatedAt: publishedAt,
    }),
  );

  const result = await postGraphQL<{
    posts: Array<{
      slug: string;
      title: string;
      author: { name: string };
      commentCount: number;
    }>;
  }>(app, {
    query: `{ posts { slug title author { name } commentCount } }`,
  });

  assert.equal(result.errors, undefined);
  assert.deepEqual(result.data?.posts, [
    {
      slug: "field-notes",
      title: "Field notes",
      author: { name: TEST_USER.name },
      commentCount: 0,
    },
  ]);
});

test("protected queries return masked domain errors", async () => {
  const { app } = createTestHarness();

  const result = await postGraphQL<{ myPosts: unknown[] }>(app, {
    query: "{ myPosts { id } }",
  });

  assert.equal(result.data, null);
  assert.equal(result.errors?.[0]?.extensions?.code, "UNAUTHENTICATED");
  assert.match(result.errors?.[0]?.message ?? "", /signed in/);
});
