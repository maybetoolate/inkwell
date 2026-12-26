import { Link } from "react-router-dom";
import { ArrowLeftIcon, BookOpenIcon } from "../components/Icons";

export function NotFoundPage() {
  return (
    <main className="not-found-page container page">
      <div className="not-found-art" aria-hidden="true">
        <span className="not-found-number">404</span>
        <span className="not-found-ring" />
        <span className="not-found-glyph">§</span>
      </div>
      <span className="eyebrow">Lost in the margins</span>
      <h1>This page has gone blank.</h1>
      <p>
        The page you were looking for does not exist, or it wandered off to become a draft
        somewhere. Let us get you back to something worth reading.
      </p>
      <div className="not-found-actions">
        <Link to="/" className="btn btn-primary btn-lg">
          <ArrowLeftIcon width={18} height={18} />
          Back to the journal
        </Link>
        <Link to="/write" className="btn btn-ghost btn-lg">
          <BookOpenIcon width={18} height={18} />
          Start writing
        </Link>
      </div>
    </main>
  );
}
