import { Link } from "react-router-dom";
import { Brand } from "./Brand";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <div className="footer-brand">
          <Brand />
          <p>A small journal about code, craft, and paying attention.</p>
        </div>

        <div className="footer-meta">
          <div className="footer-stack">
            <span className="footer-label">Under the hood</span>
            <div className="tech-pills">
              <span>Better Auth</span>
              <span>Drizzle ORM</span>
              <span>SQLite</span>
              <span>GraphQL Yoga</span>
              <span>Apollo</span>
            </div>
          </div>
          <div className="footer-links">
            <Link to="/">Journal</Link>
            <Link to="/write">Write</Link>
            <Link to="/signin">Sign in</Link>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {CURRENT_YEAR} Inkwell. A demo blog.</span>
        <span className="footer-motto">Read slowly. Write often.</span>
      </div>
    </footer>
  );
}
