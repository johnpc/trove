import { describe, it, expect, vi } from 'vitest';

const providerFor = vi.hoisted(() => vi.fn(async () => ({ tag: 'provider' })));
vi.mock('./providerFor', () => ({ providerFor }));

import { providerOf, type ProviderLookup } from './mailboxProvider';

const lookup = (provider: string | null, secrets: object[]): ProviderLookup => ({
  models: {
    Mailbox: { get: async () => ({ data: provider === null ? null : { provider } }) },
    MailboxSecret: {
      listMailboxSecretByMailboxId: async () => ({ data: secrets as never }),
    },
  },
});
const google = { clientId: 'id', clientSecret: 'secret' };

describe('providerOf', () => {
  it('builds the provider from the mailbox secret for a connected mailbox', async () => {
    const got = await providerOf(lookup('GMAIL', [{ mailboxId: 'mb' }]), 'mb', google);
    expect(got).toEqual({ tag: 'provider' });
    expect(providerFor).toHaveBeenCalledWith({ mailboxId: 'mb' }, google);
  });

  it('is null for a demo mailbox, a missing mailbox, or a mailbox without a secret', async () => {
    expect(await providerOf(lookup('DEMO', [{}]), 'mb', google)).toBeNull();
    expect(await providerOf(lookup(null, [{}]), 'mb', google)).toBeNull();
    expect(await providerOf(lookup('IMAP', []), 'mb', google)).toBeNull();
  });
});
