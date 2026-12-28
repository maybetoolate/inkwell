import { useState } from "react";
import { AlertCircleIcon } from "./Icons";

interface AuthErrorAlertProps {
  error: string | null;
}

export function AuthErrorAlert({ error }: AuthErrorAlertProps) {
  if (!error) return null;
  return (
    <div className="form-alert" role="alert">
      <AlertCircleIcon width={19} height={19} />
      <span>{error}</span>
    </div>
  );
}

interface AuthPasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  disabled: boolean;
  minLength?: number;
  hint?: string;
}

export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  disabled,
  minLength,
  hint,
}: AuthPasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="form-field">
      <div className="label-row">
        <label htmlFor={id}>{label}</label>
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
        id={id}
        type={showPassword ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        {...(minLength !== undefined ? { minLength } : {})}
        {...(hint !== undefined ? { "aria-describedby": `${id}-hint` } : {})}
      />
      {hint !== undefined && (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      )}
    </div>
  );
}

interface AuthSubmitButtonProps {
  busy: boolean;
  submitting: boolean;
  label: string;
  busyLabel: string;
}

export function AuthSubmitButton({ busy, submitting, label, busyLabel }: AuthSubmitButtonProps) {
  return (
    <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
      {submitting ? (
        <>
          <span className="spinner spinner--sm" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        label
      )}
    </button>
  );
}
