import { Link } from 'react-router-dom';
import { AuthField } from './AuthField';
import { AuthShell, AuthSubmit } from './AuthShell';
import { SocialSignIn } from './SocialSignIn';
import { useSignUpForm } from './useSignUpForm';

/** Cognito email sign-up: collect details, then confirm the emailed code. */
export function SignUp() {
  const f = useSignUpForm();

  if (f.phase === 'confirm') {
    return (
      <AuthShell title="Check your email" subtext={`Enter the code we sent to ${f.email}.`}>
        <AuthField
          label="Confirmation code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={f.code}
          onChange={f.setCode}
        />
        <AuthSubmit
          label="Confirm"
          busyLabel="Confirming…"
          busy={f.busy}
          error={f.error}
          onClick={f.submitCode}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtext="One login, every inbox, every device.">
      <SocialSignIn divider />
      <AuthField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="username"
        value={f.email}
        onChange={f.setEmail}
      />
      <AuthField
        label="Password"
        type="password"
        autoComplete="new-password"
        value={f.password}
        onChange={f.setPassword}
      />
      <AuthSubmit
        label="Create account"
        busyLabel="Creating…"
        busy={f.busy}
        error={f.error}
        onClick={f.submitDetails}
      />
      <p className="auth__alt">
        Already have an account?{' '}
        <Link className="auth__alt-link" to="/signin" replace>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
