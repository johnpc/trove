import { Link } from 'react-router-dom';
import { AuthField } from './AuthField';
import { AuthShell, AuthSubmit } from './AuthShell';
import { SocialButtons } from './SocialButtons';
import { useSignInForm } from './useSignInForm';
import { useSocialSignIn } from './useSocialSignIn';

/** Email/password sign-in for returning users. */
export function SignIn() {
  const f = useSignInForm();
  const social = useSocialSignIn();
  return (
    <AuthShell title="Welcome back" subtext="Sign in to pick up where you left off.">
      <SocialButtons
        providers={social.providers}
        busy={social.busy}
        error={social.error}
        onPick={social.pick}
        divider
      />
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
        autoComplete="current-password"
        value={f.password}
        onChange={f.setPassword}
      />
      <AuthSubmit
        label="Sign in"
        busyLabel="Signing in…"
        busy={f.busy}
        error={f.error}
        onClick={f.submit}
      />
      <p className="auth__alt">
        <Link className="auth__alt-link" to="/reset">
          Forgot password?
        </Link>
      </p>
      <p className="auth__alt">
        New to Trove?{' '}
        <Link className="auth__alt-link" to="/signup" replace>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
