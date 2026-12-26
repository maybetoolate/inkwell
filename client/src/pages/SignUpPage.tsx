import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { AlertCircleIcon } from "../components/Icons";
import { apolloClient } from "../lib/apollo";
import { signUp, useSession } from "../lib/auth-client";
import { authErrorMessage, safeNextPath } from "../lib/format";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const next = safeNextPath(location.search);
  const { data: session } = useSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session && !submitting) {
      navigate(next, { replace: true });
    }
  }, [session, submitting, next, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Tell us what to call you — names need at least 2 characters.");
      return;
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Passwords need at least 8 characters.");
      return;
    }

    setSubmitting(true);
    const { error: signUpError } = await signUp.email({
      name: cleanName,
      email: cleanEmail,
      password,
    });

    if (signUpError) {
      setError(
        authErrorMessage(
          signUpError,
          "We could not create your account. That email may already be registered.",
        ),
      );
      setSubmitting(false);
      return;
    }

    await apolloClient.clearStore();
    navigate(next, { replace: true });
  }

  return (
    <AuthLayout
      eyebrow="Join Inkwell"
      title="Make a little room for your words."
      subtitle="Create a free account to draft stories, publish them to the journal, and talk with other readers."
      footer={
        <>
          Already have an account?{" "}
          <Link to={`/signin${location.search}`}>Sign in</Link>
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
          <label htmlFor="signup-name">Your name</label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            disabled={submitting}
            autoFocus
          />
        </div>

        <div className="form-field">
          <label htmlFor="signup-email">Email address</label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="form-field">
          <div className="label-row">
            <label htmlFor="signup-password">Password</label>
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
            id="signup-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            aria-describedby="signup-password-hint"
            disabled={submitting}
          />
          <span id="signup-password-hint" className="field-hint">
            Use 8 or more characters. Your password is hashed by Better Auth.
          </span>
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner spinner--sm" aria-hidden="true" />
              Creating your account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <div className="auth-divider">
        <span>just browsing?</span>
      </div>

      <Link to={`/signin${location.search}`} className="btn btn-secondary btn-block">
        Sign in with the demo author instead
      </Link>
    </AuthLayout>
  );
}
