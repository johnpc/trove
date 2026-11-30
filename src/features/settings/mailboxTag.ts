import type { MailboxRecord } from '../../lib/dataClient';

const PROVIDER_LABEL: Record<NonNullable<MailboxRecord['provider']>, string> = {
  DEMO: 'Demo',
  GMAIL: 'Gmail',
  OUTLOOK: 'Outlook',
  ICLOUD: 'iCloud',
  IMAP: 'IMAP',
};

/** What the trailing tag says about a mailbox: its provider, or how its sync is going. */
export function mailboxTag(mb: Pick<MailboxRecord, 'provider' | 'syncStatus'>): string {
  const provider = PROVIDER_LABEL[mb.provider ?? 'DEMO'];
  switch (mb.syncStatus) {
    case 'CONNECTING':
    case 'SYNCING':
      return `${provider} · syncing`;
    case 'ERROR':
      return `${provider} · needs attention`;
    default:
      return provider;
  }
}
