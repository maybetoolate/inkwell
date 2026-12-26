import { Comment } from "../domain/entities/comment.ts";
import { Post } from "../domain/entities/post.ts";
import { CommentContent } from "../domain/value-objects/comment-content.ts";
import { PostContent } from "../domain/value-objects/post-content.ts";
import { PostTitle } from "../domain/value-objects/post-title.ts";
import { Slug } from "../domain/value-objects/slug.ts";
import type { CommentRepository } from "../repositories/comment.repository.ts";
import type { PostRepository } from "../repositories/post.repository.ts";
import type { SessionRepository } from "../repositories/session.repository.ts";
import type { UserRepository } from "../repositories/user.repository.ts";
import type {
  Clock,
  IdGenerator,
  Logger,
  RegistrationData,
  UserRegistrar,
} from "./ports.ts";

export const DEMO_ACCOUNTS = {
  maya: { name: "Maya Chen", email: "demo@inkwell.blog", password: "demo1234" },
  elias: {
    name: "Elias Ward",
    email: "elias@inkwell.blog",
    password: "demo1234",
  },
  jon: { name: "Jon Bell", email: "reader@inkwell.blog", password: "demo1234" },
} as const;

type DemoAccountKey = keyof typeof DEMO_ACCOUNTS;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const seedPosts = [
  {
    author: "maya",
    title: "The quiet power of small tools",
    slug: "the-quiet-power-of-small-tools",
    age: 5 * DAY,
    content: [
      "There is a particular kind of software that never asks for a keynote. It opens quickly, does one thing honestly, and then gets out of the way. A plain text editor. A notebook that is just a notebook. A script you wrote in an afternoon and still use every morning.",
      "We tend to overlook these tools because they do not scale. There is no enterprise tier, no onboarding flow, and no dashboard to admire. But scale is not the only measure of value. A small tool that fits the shape of your work can save you a little attention every day, and attention is the only budget that never gets an annual raise.",
      "The best small tools share three habits. They store your work in formats you can read without them. They are obvious enough that you can hold the whole thing in your head. And they fail gracefully, which is a polite way of saying they never hold your words hostage.",
      "I have started judging new software by a simpler question: what does it let me stop thinking about? A good calendar hides scheduling. A good writing app hides formatting. The point is not to have more features. The point is to leave more of your mind available for the thing you actually sat down to do.",
      "None of this is an argument against ambitious software. It is an argument for keeping a few small rooms in your life where the furniture is exactly where you left it. Open the file, write the sentence, close the lid. That is a feature list worth protecting.",
    ].join("\n\n"),
  },
  {
    author: "elias",
    title: "Notes on building for the long term",
    slug: "building-for-the-long-term",
    age: 3 * DAY,
    content: [
      "Every project begins with a clean slate and a quiet lie: that the hard part is getting the first version out the door. The first version is the easy part. It is the second year that tests what you made, when the original excitement has worn off and real people are depending on the decisions you made in a hurry.",
      "Long-lived projects tend to be boring in specific ways. Their data lives in ordinary places. Their dependencies change slowly. Their authors write down why something is the way it is, even when the answer is unflattering. Boring is not a lack of imagination; it is imagination pointed at the future.",
      "I keep a short list of questions for any new feature. What happens when this breaks at three in the morning? Who will understand this in eighteen months? Can we remove it without rewriting everything around it? If the answer to any of those is a shrug, the feature is not finished yet. It is merely present.",
      "The most underrated tool for long-term work is subtraction. Removing an option makes the remaining ones clearer. Deleting a clever abstraction makes the next change smaller. A codebase that is easy to leave alone is often more valuable than one that is impressive to open.",
      "None of us get to decide how our work ages. We only decide how much care we leave inside it. Write the note. Choose the simple schema. Keep the deployment script in the repository. Future you is a stranger, and strangers deserve good directions.",
    ].join("\n\n"),
  },
  {
    author: "maya",
    title: "A field guide to slower mornings",
    slug: "a-field-guide-to-slower-mornings",
    age: 1 * DAY,
    content: [
      "For most of last year my mornings started with a small avalanche. Phone first, headlines second, a dozen tiny emergencies before coffee. None of them were mine. By the time I sat down to do real work, my attention had already been spent on things I could not influence.",
      "So I tried an experiment: nothing with a screen before the first cup of tea is finished. No news, no inbox, no quick glance at messages. It sounded almost too small to matter. It changed the whole day.",
      "The first ten minutes are now deliberately uneventful. I open a window, put the kettle on, and write three lines in a paper notebook about what I noticed. Sometimes the lines are about a dream or the weather. Sometimes they are about a bug I could not find yesterday, which is usually when the answer arrives.",
      "Slow mornings are not about productivity hacks or elaborate routines. You do not need a journal with a ribbon or a special chair. You need a little friction between waking up and being pulled into someone else's priorities. Friction is a feature.",
      "The rest of the day is still loud. Messages still arrive, deadlines still move, and the avalanche is always waiting just past noon. But it no longer gets to be the first thing I hear. That seems worth protecting, one ordinary morning at a time.",
    ].join("\n\n"),
  },
  {
    author: "elias",
    title: "Why we still write things down",
    slug: "why-we-still-write-things-down",
    age: 7 * HOUR,
    content: [
      "A friend recently asked why I keep a notebook when I have a phone that can record anything. It was a fair question, and the honest answer had little to do with nostalgia. Writing by hand is slow enough to keep up with thinking, and permanent enough to surprise me later.",
      "The value of a note is rarely in the moment you make it. It is in the second meeting, months later, when you can point to the exact sentence where an idea changed. Memory is a fine storyteller and a terrible witness. Notes are the witnesses.",
      "I have a few rules for keeping them. Date everything. Write the question, not just the conclusion. Keep one notebook for the things you are afraid you will forget, and let it be messy. A notebook that looks like a filing cabinet is usually a notebook nobody opens.",
      "Writing things down is also a way of paying attention to other people. The best line from a conversation, the name of a book a friend recommended, the reason a decision felt right at the time. Recording these things says: this mattered enough to keep.",
      "We will never read most of what we write. That is fine. A map is not valuable because you trace every road; it is valuable because it helps you find your way back to the places you meant to go.",
    ].join("\n\n"),
  },
] as const;

const seedComments = [
  {
    postSlug: "building-for-the-long-term",
    author: "jon",
    content:
      "The question about who will understand it in eighteen months has saved me from at least two clever abstractions. Saving this list.",
    age: 40 * HOUR,
  },
  {
    postSlug: "a-field-guide-to-slower-mornings",
    author: "elias",
    content:
      "Tried the no-screens-before-tea rule for a week. The first two days were restless; by Friday it was the calmest part of my morning.",
    age: 16 * HOUR,
  },
  {
    postSlug: "why-we-still-write-things-down",
    author: "jon",
    content:
      "\"Memory is a fine storyteller and a terrible witness\" is going straight into my notebook.",
    age: 5 * HOUR,
  },
  {
    postSlug: "why-we-still-write-things-down",
    author: "maya",
    content:
      "The idea that most notes are never reread, and that this is fine, is such a relief. I always felt behind on my own notebooks.",
    age: 2 * HOUR,
  },
] as const;

export interface SeedDependencies {
  users: UserRepository;
  sessions: SessionRepository;
  posts: PostRepository;
  comments: CommentRepository;
  registrar: UserRegistrar;
  clock: Clock;
  ids: IdGenerator;
  logger: Logger;
}

/**
 * Populates an empty database with demo authors, posts and comments.
 * Existing content is never overwritten, so it is safe to run on every boot.
 */
export class SeedService {
  private readonly deps: SeedDependencies;

  constructor(deps: SeedDependencies) {
    this.deps = deps;
  }

  async seedIfEmpty(): Promise<boolean> {
    if ((await this.deps.posts.count()) > 0) {
      this.deps.logger.debug("Seed skipped; posts already exist");
      return false;
    }

    this.deps.logger.debug("Seeding demo content", {
      posts: seedPosts.length,
      comments: seedComments.length,
    });

    const userIds: Record<DemoAccountKey, string> = {
      maya: await this.ensureUser(DEMO_ACCOUNTS.maya),
      elias: await this.ensureUser(DEMO_ACCOUNTS.elias),
      jon: await this.ensureUser(DEMO_ACCOUNTS.jon),
    };

    const now = this.deps.clock.now();
    const postIds = new Map<string, string>();

    for (const seed of seedPosts) {
      const publishedAt = new Date(now.getTime() - seed.age);
      const post = new Post({
        id: this.deps.ids.generate(),
        authorId: userIds[seed.author],
        title: new PostTitle(seed.title),
        slug: Slug.fromPersisted(seed.slug),
        content: new PostContent(seed.content),
        published: true,
        publishedAt,
        createdAt: publishedAt,
        updatedAt: publishedAt,
      });
      const created = await this.deps.posts.create(post);
      postIds.set(seed.slug, created.id);
    }

    for (const seed of seedComments) {
      const postId = postIds.get(seed.postSlug);
      if (!postId) continue;

      await this.deps.comments.create(
        new Comment({
          id: this.deps.ids.generate(),
          postId,
          authorId: userIds[seed.author],
          content: new CommentContent(seed.content),
          createdAt: new Date(now.getTime() - seed.age),
        }),
      );
    }

    // Registering demo authors through Better Auth creates sessions for them;
    // nobody should be logged in until they actually sign in themselves.
    await this.deps.sessions.deleteAll();

    this.deps.logger.debug("Demo content seeded", {
      users: Object.keys(userIds).length,
      posts: postIds.size,
      comments: seedComments.length,
    });
    return true;
  }

  private async ensureUser(account: RegistrationData): Promise<string> {
    const existing = await this.deps.users.findByEmail(account.email);
    if (existing) {
      this.deps.logger.debug("Seed user already exists", {
        userId: existing.id,
      });
      return existing.id;
    }

    const registered = await this.deps.registrar.register(account);
    this.deps.logger.debug("Registered seed user", { userId: registered.id });
    return registered.id;
  }
}
