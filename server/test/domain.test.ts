import assert from "node:assert/strict";
import test from "node:test";
import { Post } from "../src/domain/entities/post.ts";
import { ValidationError } from "../src/domain/errors.ts";
import { PostContent } from "../src/domain/value-objects/post-content.ts";
import { PostTitle } from "../src/domain/value-objects/post-title.ts";
import { Slug } from "../src/domain/value-objects/slug.ts";

const content =
  "A short essay about small tools, long-lived software, and paying attention to ordinary mornings.";

test("value objects trim input and enforce their limits", () => {
  const title = new PostTitle("  A quiet morning  ");
  assert.equal(title.toString(), "A quiet morning");
  assert.equal(new PostContent(content).readingTime, 1);
  assert.throws(() => new PostTitle("no"), ValidationError);
  assert.throws(() => new PostContent("too short"), ValidationError);
});

test("slug generation normalizes accents and falls back safely", () => {
  assert.equal(Slug.fromTitle("Café déjà vu!").toString(), "cafe-deja-vu");
  assert.equal(Slug.fromTitle("!!?").toString(), "post");
  assert.equal(Slug.fromTitle("A title").withSuffix(2).toString(), "a-title-2");
});

test("Post publish/unpublish rules preserve the first published date", () => {
  const createdAt = new Date("2026-01-01T00:00:00.000Z");
  const firstPublish = new Date("2026-01-02T00:00:00.000Z");
  const rePublish = new Date("2026-01-04T00:00:00.000Z");

  const post = new Post({
    id: "post-1",
    authorId: "author-1",
    title: new PostTitle("Small tools"),
    slug: Slug.fromTitle("Small tools"),
    content: new PostContent(content),
    published: false,
    publishedAt: null,
    createdAt,
    updatedAt: createdAt,
  });

  const published = post.applyUpdate({ published: true }, firstPublish);
  assert.equal(published?.published, true);
  assert.equal(published?.publishedAt?.toISOString(), firstPublish.toISOString());

  const unpublished = published?.applyUpdate({ published: false }, rePublish);
  assert.equal(unpublished?.published, false);
  assert.equal(unpublished?.publishedAt, null);

  const republished = unpublished?.applyUpdate({ published: true }, rePublish);
  assert.equal(republished?.publishedAt?.toISOString(), rePublish.toISOString());
  assert.equal(post.applyUpdate({}, rePublish), null);
});
