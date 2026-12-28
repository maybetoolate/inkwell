import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthErrorAlert, AuthPasswordField, AuthSubmitButton } from "../components/AuthForm";
import { AuthLayout } from "../components/AuthLayout";
import { signUpWithEmail } from "../lib/auth-actions";
import { authErrorMessage } from "../lib/format";
import { useAuthRedirect } from "../lib/use-auth-redirect";

function isValidEmail(value: string): boolean {
  const parts = value.split("@");
  if (parts.length !== 2) return false;
  const local = parts[0];
  const domain = parts[1];
  if (!local || !domain || /\s/.test(value)) return false;
  const labels = domain.split(".");
  return labels.length >= 2 && labels.every((label) => label.length > 0);
}

export function SignUpPage() {
  const { navigate, location, next } = useAuthRedirect();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    if (!isValidEmail(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Passwords need at least 8 characters.");
      return;
    }

    setSubmitting(true);
    const { error: signUpError } = await signUpWithEmail({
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

    navigate(next, { replace: true });
  }

  return (
    <AuthLayout
      eyebrow="Join Inkwell"
      title="Make a little room for your words."
      subtitle="Create a free account to draft stories, publish them to the journal, and talk with other readers."
      footer={
        <>
          Already have an account? <Link to={`/signin${location.search}`}>Sign in</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthErrorAlert error={error} />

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

        <AuthPasswordField
          id="signup-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          disabled={submitting}
          minLength={8}
          hint="Use 8 or more characters. Your password is hashed by Better Auth."
        />

        <AuthSubmitButton
          busy={submitting}
          submitting={submitting}
          label="Create account"
          busyLabel="Creating your account…"
        />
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
