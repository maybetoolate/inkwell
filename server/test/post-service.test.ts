import assert from "node:assert/strict";
import test from "node:test";
import { createContainer } from "../src/container.ts";
import { ForbiddenError, NotFoundError, ValidationError } from "../src/domain/errors.ts";
import { createInMemoryDatabase } from "./helpers/in-memory-database.ts";

const content =
  "A short essay about small tools, long-lived software, and paying attention to ordinary mornings.";

function createServices() {
  let now = new Date("2026-01-01T09:00:00.000Z");
  let nextId = 0;
  const database = createInMemoryDatabase();
  const container = createContainer(database, {
    registrar: { register: async () => ({ id: "unused" }) },
    clock: { now: () => now },
    ids: { generate: () => `id-${++nextId}` },
  });
  return {
    container,
    database,
    setNow(value: string) {
      now = new Date(value);
    },
  };
}

test("creating posts defaults to a draft and generates unique slugs", async () => {
  const { container } = createServices();
  const posts = container.services.posts;

  const first = await posts.create("author-1", { title: "Small Tools", content });
  const second = await posts.create("author-1", { title: "Small Tools", content });

  assert.equal(first.published, false);
  assert.equal(first.slug.toString(), "small-tools");
  assert.equal(second.slug.toString(), "small-tools-2");
});

test("updating enforces ownership and publish transitions", async () => {
  const { container, setNow } = createServices();
  const posts = container.services.posts;
  const created = await posts.create("author-1", { title: "Small Tools", content });

  await assert.rejects(
    () => posts.update("someone-else", created.id, { title: "Hijacked title" }),
    ForbiddenError,
  );
  await assert.rejects(() => posts.update("author-1", created.id, {}), ValidationError);
  await assert.rejects(() => posts.update("author-1", "missing", { title: "Nope" }), NotFoundError);

  setNow("2026-01-03T12:00:00.000Z");
  const published = await posts.update("author-1", created.id, { published: true });
  assert.equal(published.published, true);
  assert.equal(published.publishedAt?.toISOString(), "2026-01-03T12:00:00.000Z");
});

test("visibility hides drafts from other readers", async () => {
  const { container } = createServices();
  const posts = container.services.posts;
  const draft = await posts.create("author-1", { title: "Working draft", content });

  assert.equal(await posts.getVisibleBySlug(draft.slug.toString(), "author-1"), draft);
  assert.equal(await posts.getVisibleBySlug(draft.slug.toString(), "reader-1"), null);
  assert.equal(await posts.getVisibleBySlug(draft.slug.toString()), null);
});
