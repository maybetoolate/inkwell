import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { AuthLayout } from "../components/AuthLayout";
import { AlertCircleIcon, ArrowRightIcon } from "../components/Icons";
import { apolloClient } from "../lib/apollo";
import { signIn, useSession } from "../lib/auth-client";
import { authErrorMessage, safeNextPath } from "../lib/format";

const DEMO_EMAIL = "demo@inkwell.blog";
const DEMO_PASSWORD = "demo1234";

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const next = safeNextPath(location.search);
  const { data: session } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const busy = submitting || demoLoading;

  useEffect(() => {
    if (session && !busy) {
      navigate(next, { replace: true });
    }
  }, [session, busy, next, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.");
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn.email({
      email: email.trim().toLowerCase(),
      password,
      rememberMe: true,
    });

    if (signInError) {
      setError(authErrorMessage(signInError, "That email and password do not match."));
      setSubmitting(false);
      return;
    }

    await apolloClient.clearStore();
    navigate(next, { replace: true });
  }

  async function handleDemoSignIn() {
    if (busy) return;
    setError(null);
    setDemoLoading(true);

    const { error: signInError } = await signIn.email({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      rememberMe: true,
    });

    if (signInError) {
      setError(authErrorMessage(signInError, "The demo account could not be signed in."));
      setDemoLoading(false);
      return;
    }

    await apolloClient.clearStore();
    navigate(next, { replace: true });
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Good to see you again."
      subtitle="Sign in to pick up your drafts, publish a new story, and join the conversation."
      footer={
        <>
          New to Inkwell?{" "}
          <Link to={`/signup${location.search}`}>Create an account</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="form-alert" role="alert">
            <AlertCircleIcon width={19} height={19} />
            <span>{error}</span>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="signin-email">Email address</label>
          <input
            id="signin-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
            autoFocus
          />
        </div>

        <div className="form-field">
          <div className="label-row">
            <label htmlFor="signin-password">Password</label>
            <button
              type="button"
              className="text-btn"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="signin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {submitting ? (
            <>
              <span className="spinner spinner--sm" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <div className="auth-divider">
        <span>or try it without signing up</span>
      </div>

      <button
        type="button"
        className="demo-card"
        onClick={() => void handleDemoSignIn()}
        disabled={busy}
      >
        <Avatar name="Maya Chen" size="md" />
        <span className="demo-card-text">
          <strong>Use the demo author</strong>
          <span>demo@inkwell.blog · demo1234</span>
        </span>
        <span className="demo-card-action">
          {demoLoading ? "Signing in…" : "Continue"}
          {!demoLoading && <ArrowRightIcon width={16} height={16} />}
        </span>
      </button>
    </AuthLayout>
  );
}
