/** What a provider's search hands back: hits, newest first, each able to load
 * itself — the whole message is read only for a hit Trove does not hold yet. */
import type { IncomingMessage } from './incoming';
import type { MessagePlace } from './places';

interface LoadedHit {
  message: IncomingMessage;
  /** Where the provider holds it: the inbox, archived, or a folder. */
  place: MessagePlace;
}

export interface Hit {
  /** The provider's id for it (Gmail's message id; IMAP's Message-ID). */
  externalId: string;
  load(): Promise<LoadedHit>;
}

/** A Message row as the search returns it (the data client's rows carry more;
 * these are the fields the search itself reads). */
export interface FoundRow {
  id: string;
  mailboxId: string;
  receivedAt: string;
  externalId?: string | null;
}

/** Turns hits into rows: the rows Trove already holds come back as they are,
 * the rest are imported — up to `max` rows, `maxImports` of them new, and
 * only while `left()` says there is time. Hits are taken in order (newest
 * first), so a budget that runs out costs the oldest. May be called once per
 * folder, side by side: the caps are shared. `concurrency` is how many hits
 * may load at once (one on an IMAP session). */
export interface Collector {
  (hits: Hit[], concurrency?: number): Promise<FoundRow[]>;
}
