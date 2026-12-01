import { PROBLEM_ID } from './draftProblem';

/** Why Send is off (a hint), or why the last send failed (an alert). Send
 * points at this line by id, so the reason travels with the button. */
export function ComposeNote({ problem, error }: { problem: string | null; error: string | null }) {
  if (problem)
    return (
      <p
        id={PROBLEM_ID}
        className="tv-muted compose__note"
        aria-live="polite"
        data-testid="compose-problem"
      >
        {problem}
      </p>
    );
  if (error)
    return (
      <p
        id={PROBLEM_ID}
        className="auth__error compose__note"
        role="alert"
        data-testid="compose-problem"
      >
        {error}
      </p>
    );
  return null;
}
