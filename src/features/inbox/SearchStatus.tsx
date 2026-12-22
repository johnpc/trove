import { IonSpinner } from '@ionic/react';

/** One quiet line under the rows while the mail server is being asked, and
 * one when it could not be: what is on screen is what Trove holds. Nothing
 * once the answer is in — the rows ARE the answer. */
export function SearchStatus({ searching, failed }: { searching: boolean; failed: boolean }) {
  if (searching)
    return (
      <p className="inbox__searching tv-muted" role="status" data-testid="search-status">
        <IonSpinner name="lines-small" aria-hidden="true" />
        Searching your mail…
      </p>
    );
  if (failed)
    return (
      <p className="inbox__searching tv-muted" role="status" data-testid="search-status">
        Your mail server didn’t answer; showing what Trove holds.
      </p>
    );
  return null;
}
