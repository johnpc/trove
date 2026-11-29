import { AuthField } from './AuthField';
import { AuthShell, AuthSubmit } from './AuthShell';
import { useResetPasswordForm } from './useResetPasswordForm';

/** Forgot-password: request a code by email, then choose a new password. */
export function ResetPassword() {
  const f = useResetPasswordForm();

  if (f.phase === 'confirm') {
    return (
      <AuthShell title="Set a new password" subtext={`We emailed a code to ${f.email}.`}>
        <AuthField
          label="Reset code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={f.code}
          onChange={f.setCode}
        />
        <AuthField
          label="New password"
          type="password"
          autoComplete="new-password"
          value={f.password}
          onChange={f.setPassword}
        />
        <AuthSubmit
          label="Save and sign in"
          busyLabel="Saving…"
          busy={f.busy}
          error={f.error}
          onClick={f.submitNewPassword}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot your password?" subtext="We’ll email you a code to reset it.">
      <AuthField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="username"
        value={f.email}
        onChange={f.setEmail}
      />
      <AuthSubmit
        label="Send code"
        busyLabel="Sending…"
        busy={f.busy}
        error={f.error}
        onClick={f.submitEmail}
      />
    </AuthShell>
  );
}
