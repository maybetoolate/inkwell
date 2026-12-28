import assert from "node:assert/strict";
import test from "node:test";
import {
  authErrorMessage,
  coverVariant,
  formatDate,
  formatRelativeTime,
  initialsOf,
  isValidEmail,
  paragraphsOf,
  readingTimeOf,
  safeNextPath,
  wordCount,
} from "../src/lib/format.ts";

test("safeNextPath allows root-relative paths and rejects external targets", () => {
  assert.equal(safeNextPath("?next=/posts/small-tools"), "/posts/small-tools");
  assert.equal(safeNextPath("?next=%2Fedit%2Fdraft%3Ftab%3Dbody"), "/edit/draft?tab=body");
  assert.equal(safeNextPath("?next=https://example.com"), "/");
  assert.equal(safeNextPath("?next=//example.com/posts"), "/");
  assert.equal(safeNextPath("?next=posts/small-tools"), "/");
  assert.equal(safeNextPath("?next=javascript:alert(1)"), "/");
  assert.equal(safeNextPath(""), "/");
});

test("authErrorMessage prefers GraphQL messages and falls back cleanly", () => {
  assert.equal(authErrorMessage(null, "Try again"), "Try again");
  assert.equal(authErrorMessage("boom", "Try again"), "Try again");
  assert.equal(authErrorMessage({ message: "   " }, "Try again"), "Try again");
  assert.equal(
    authErrorMessage(
      {
        message: "fallback message",
        statusText: "Bad Request",
        graphQLErrors: [{ message: "Email already registered" }],
      },
      "Try again",
    ),
    "Email already registered",
  );
  assert.equal(
    authErrorMessage(
      { message: "Network failed", statusText: "Bad Request", graphQLErrors: [{ message: "  " }] },
      "Try again",
    ),
    "Network failed",
  );
  assert.equal(authErrorMessage({ statusText: "Bad Request" }, "Try again"), "Bad Request");
});

test("formatDate renders readable dates and handles empty input", () => {
  const noon = new Date(2026, 0, 2, 12).toISOString();
  assert.equal(formatDate(noon), "Jan 2, 2026");
  assert.equal(formatDate(null), "");
  assert.equal(formatDate(undefined), "");
  assert.equal(formatDate(""), "");
});

test("formatRelativeTime describes recent and future times", () => {
  const now = Date.now();
  const minutesAgo = new Date(now - 5 * 60 * 1000).toISOString();
  const daysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();
  const hoursAhead = new Date(now + 2 * 60 * 60 * 1000).toISOString();

  assert.equal(formatRelativeTime(minutesAgo), "5 minutes ago");
  assert.equal(formatRelativeTime(daysAgo), "3 days ago");
  assert.equal(formatRelativeTime(hoursAhead), "in 2 hours");
  assert.equal(formatRelativeTime(new Date(now).toISOString()), "just now");
  assert.equal(formatRelativeTime("not-a-date"), "");
});

test("initialsOf uses at most two name parts", () => {
  assert.equal(initialsOf("Ada Lovelace"), "AL");
  assert.equal(initialsOf("  grace   brewster   hopper "), "GB");
  assert.equal(initialsOf("ada"), "A");
  assert.equal(initialsOf("   "), "");
});

test("wordCount and readingTimeOf handle empty and long text", () => {
  const twoHundred = "word ".repeat(200).trim();
  assert.equal(wordCount("   \n\t "), 0);
  assert.equal(wordCount("one two\nthree"), 3);
  assert.equal(readingTimeOf(""), 1);
  assert.equal(readingTimeOf(twoHundred), 1);
  assert.equal(readingTimeOf(`${twoHundred} extra`), 2);
  assert.equal(readingTimeOf("word ".repeat(401).trim()), 3);
});

test("paragraphsOf splits blank-line separated paragraphs and trims them", () => {
  assert.deepEqual(
    paragraphsOf("First paragraph.\n\n  Second paragraph,\n  wrapped.  \n\n\n\nThird."),
    ["First paragraph.", "Second paragraph,\n  wrapped.", "Third."],
  );
  assert.deepEqual(paragraphsOf("   \n\n  "), []);
  assert.deepEqual(paragraphsOf(""), []);
});

test("coverVariant maps slugs deterministically onto four variants", () => {
  assert.equal(coverVariant("hello"), 3);
  assert.equal(coverVariant("small-tools"), 0);
  assert.equal(coverVariant("a"), 1);
  assert.equal(coverVariant("inkwell"), 0);
  assert.equal(coverVariant("quiet-morning"), 3);
});

test("isValidEmail accepts plain addresses and rejects malformed ones", () => {
  assert.equal(isValidEmail("ada@example.com"), true);
  assert.equal(isValidEmail("ada.lovelace+notes@mail.example.co.uk"), true);
  for (const invalid of [
    "",
    "ada",
    "ada@",
    "@example.com",
    "ada@example",
    "ada@example.",
    "ada@.example.com",
    "ada@example..com",
    "ada@@example.com",
    "ada lovelace@example.com",
  ]) {
    assert.equal(isValidEmail(invalid), false);
  }
});
