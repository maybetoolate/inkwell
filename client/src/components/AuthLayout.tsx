import type { ReactNode } from "react";
import { SparklesIcon } from "./Icons";

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ eyebrow, title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="auth-page container page">
      <div className="auth-shell reveal">
        <section className="auth-form-panel">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <p className="auth-switch">{footer}</p>
        </section>

        <aside className="auth-aside" aria-label="About Inkwell">
          <span className="auth-aside-glow auth-aside-glow--one" aria-hidden="true" />
          <span className="auth-aside-glow auth-aside-glow--two" aria-hidden="true" />
          <div className="auth-aside-content">
            <span className="eyebrow eyebrow--light">
              <SparklesIcon width={15} height={15} />
              The Inkwell Journal
            </span>
            <blockquote>
              “We tend to overlook small tools because they do not scale. But scale is not the
              only measure of value.”
            </blockquote>
            <span className="auth-aside-source">
              Maya Chen · The quiet power of small tools
            </span>
          </div>

          <div className="auth-aside-footer">
            <span className="auth-aside-label">A full-stack demo</span>
            <div className="tech-pills tech-pills--light">
              <span>Better Auth</span>
              <span>Drizzle ORM</span>
              <span>SQLite</span>
              <span>GraphQL Yoga</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
