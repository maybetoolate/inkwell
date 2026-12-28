import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthErrorAlert, AuthPasswordField, AuthSubmitButton } from "../components/AuthForm";
import { Avatar } from "../components/Avatar";
import { AuthLayout } from "../components/AuthLayout";
import { ArrowRightIcon } from "../components/Icons";
import { signInWithEmail } from "../lib/auth-actions";
import { authErrorMessage } from "../lib/format";
import { useAuthRedirect } from "../lib/use-auth-redirect";

const DEMO_EMAIL = "demo@inkwell.blog";
const DEMO_PASSWORD = "demo1234";

export function SignInPage() {
  const { navigate, location, next } = useAuthRedirect();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const busy = submitting || demoLoading;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.");
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signInWithEmail({
      email: email.trim().toLowerCase(),
      password,
      rememberMe: true,
    });

    if (signInError) {
      setError(authErrorMessage(signInError, "That email and password do not match."));
      setSubmitting(false);
      return;
    }

    navigate(next, { replace: true });
  }

  async function handleDemoSignIn() {
    if (busy) return;
    setError(null);
    setDemoLoading(true);

    const { error: signInError } = await signInWithEmail({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      rememberMe: true,
    });

    if (signInError) {
      setError(authErrorMessage(signInError, "The demo account could not be signed in."));
      setDemoLoading(false);
      return;
    }

    navigate(next, { replace: true });
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Good to see you again."
      subtitle="Sign in to pick up your drafts, publish a new story, and join the conversation."
      footer={
        <>
          New to Inkwell? <Link to={`/signup${location.search}`}>Create an account</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthErrorAlert error={error} />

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
          />
        </div>

        <AuthPasswordField
          id="signin-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder="Your password"
          disabled={busy}
        />

        <AuthSubmitButton
          busy={busy}
          submitting={submitting}
          label="Sign in"
          busyLabel="Signing in…"
        />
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
