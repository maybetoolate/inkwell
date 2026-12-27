import { useQuery } from "@apollo/client/react";
import { Link } from "react-router-dom";
import { PostCard } from "../components/PostCard";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  BookOpenIcon,
  PenIcon,
  SparklesIcon,
} from "../components/Icons";
import { ErrorState } from "../components/StatePanels";
import { useSession } from "../lib/auth-client";
import { PostsDocument } from "../lib/graphql";

function HomeSkeleton() {
  return (
    <div className="home-skeleton" aria-label="Loading stories" role="status">
      <div className="skeleton skeleton--featured" />
      <div className="home-skeleton-grid">
        <div className="skeleton skeleton--card" />
        <div className="skeleton skeleton--card" />
        <div className="skeleton skeleton--card" />
      </div>
    </div>
  );
}

export function HomePage() {
  const { data: session } = useSession();
  const { data, loading, error, refetch } = useQuery(PostsDocument, {
    fetchPolicy: "cache-and-network",
  });

  const posts = data?.posts ?? [];
  const featured = posts[0];
  const rest = posts.slice(1);
  const authorCount = new Set(posts.map((post) => post.author.id)).size;

  return (
    <main>
      <section className="container hero">
        <div className="hero-copy reveal">
          <span className="eyebrow">
            <SparklesIcon width={15} height={15} />A demo journal · Issue No. 01
          </span>
          <h1>
            Ideas worth <em>slowing down</em> for.
          </h1>
          <p className="hero-lead">
            Inkwell is a small corner of the internet for essays about code, craft, and paying
            attention. Read something good, then write something of your own.
          </p>
          <div className="hero-actions">
            <a href="#latest" className="btn btn-primary btn-lg">
              Start reading
              <ArrowDownIcon width={18} height={18} />
            </a>
            {session ? (
              <Link to="/write" className="btn btn-ghost btn-lg">
                <PenIcon width={18} height={18} />
                Write a post
              </Link>
            ) : (
              <Link to="/signup" className="btn btn-ghost btn-lg">
                Join as a writer
              </Link>
            )}
          </div>
          <dl className="hero-stats">
            <div>
              <dt>Stories</dt>
              <dd>{data ? posts.length : "—"}</dd>
            </div>
            <div>
              <dt>Writers</dt>
              <dd>{data ? authorCount : "—"}</dd>
            </div>
            <div>
              <dt>Powered by</dt>
              <dd className="hero-stats-tech">SQLite + GraphQL</dd>
            </div>
          </dl>
        </div>

        <div className="hero-art reveal" style={{ animationDelay: "120ms" }} aria-hidden="true">
          <div className="hero-poster">
            <span className="poster-glow poster-glow--one" />
            <span className="poster-glow poster-glow--two" />
            <div className="poster-top">
              <span>Inkwell Journal</span>
              <span>Vol. 01</span>
            </div>
            <div className="poster-center">
              <span className="poster-star">✳</span>
              <p>
                Read slowly.
                <br />
                <em>Write often.</em>
              </p>
            </div>
            <div className="poster-note">
              <span className="poster-quote">“</span>
              <p>
                The point is to leave more of your mind available for the thing you actually sat
                down to do.
              </p>
              <span className="poster-note-source">— The quiet power of small tools</span>
            </div>
            <div className="poster-bottom">
              <span>EST. 2026</span>
              <span>Read · Write · Repeat</span>
            </div>
          </div>
        </div>
      </section>

      <section id="latest" className="container section latest-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Fresh from the notebook</span>
            <h2>Latest stories</h2>
          </div>
          <span className="section-aside">
            <BookOpenIcon width={16} height={16} />
            {posts.length > 0
              ? `${posts.length} ${posts.length === 1 ? "essay" : "essays"} to linger over`
              : "A blank page, for now"}
          </span>
        </div>

        {loading && !data ? (
          <HomeSkeleton />
        ) : error && !data ? (
          <ErrorState
            message={
              error.message ||
              "The journal could not be loaded. Is the API server running on port 4000?"
            }
            onRetry={() => void refetch()}
          />
        ) : !featured ? (
          <div className="state-panel state-panel--empty">
            <span className="state-icon" aria-hidden="true">
              <PenIcon width={24} height={24} />
            </span>
            <h3>The first page is still blank</h3>
            <p>No stories have been published yet. Be the first to put something into the world.</p>
            <Link to={session ? "/write" : "/signup"} className="btn btn-primary">
              {session ? "Write the first story" : "Become the first writer"}
            </Link>
          </div>
        ) : (
          <>
            <PostCard post={featured} index={0} featured />
            {rest.length > 0 && (
              <div className="post-grid">
                {rest.map((post, index) => (
                  <PostCard key={post.id} post={post} index={index + 1} />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <section className="container cta-section">
        <div className="cta-band reveal">
          <span className="cta-orbit cta-orbit--one" aria-hidden="true" />
          <span className="cta-orbit cta-orbit--two" aria-hidden="true" />
          <div className="cta-copy">
            <span className="eyebrow eyebrow--light">Your turn</span>
            <h2>Have a thought worth keeping?</h2>
            <p>
              Sign in with the demo author or create your own account, draft something in the
              editor, publish it, and join the conversation in the comments.
            </p>
          </div>
          <div className="cta-actions">
            <Link to={session ? "/write" : "/signup"} className="btn btn-light btn-lg">
              {session ? "Open the editor" : "Start writing"}
              <ArrowRightIcon width={18} height={18} />
            </Link>
            {!session && (
              <Link to="/signin" className="btn btn-ghost-light btn-lg">
                Try the demo account
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
