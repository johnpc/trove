import { describe, it, expect, vi } from 'vitest';
import { openOrRecord } from './openOrRecord';
import { RateLimited } from './gmailTypes';
import type { MailProvider, Store } from './types';

const storeWith = (updateMailbox: Store['updateMailbox']) => ({ updateMailbox }) as Store;
const provider = { kind: 'p' } as never as MailProvider;

describe('openOrRecord', () => {
  it('hands the provider through untouched', async () => {
    const update = vi.fn(async () => {});
    expect(
      await openOrRecord(
        async () => provider,
        storeWith(update),
        'mb',
        () => {},
      ),
    ).toBe(provider);
    expect(update).not.toHaveBeenCalled();
  });

  it('writes a credential failure on the mailbox, one plain line, then rethrows it', async () => {
    const update = vi.fn(async () => {});
    const open = async () => {
      throw new Error(
        'Gmail 400: {"error":"invalid_grant","error_description":"Token has been expired or revoked."}',
      );
    };
    await expect(openOrRecord(open, storeWith(update), 'mb', () => {})).rejects.toThrow(
      'invalid_grant',
    );
    expect(update).toHaveBeenCalledWith('mb', {
      syncStatus: 'ERROR',
      syncError: 'Gmail 400: Token has been expired or revoked.',
    });
  });

  it('a busy provider leaves no mark; a write that fails is logged, not thrown', async () => {
    const update = vi.fn(async () => {});
    const busy = async () => {
      throw new RateLimited('slow down');
    };
    await expect(openOrRecord(busy, storeWith(update), 'mb', () => {})).rejects.toThrow(
      'slow down',
    );
    expect(update).not.toHaveBeenCalled();
    const log: string[] = [];
    const broken = vi.fn(async () => {
      throw new Error('table gone');
    });
    const open = async () => {
      throw new Error('bad password');
    };
    await expect(openOrRecord(open, storeWith(broken), 'mb', (s) => log.push(s))).rejects.toThrow(
      'bad password',
    );
    expect(log).toEqual(['could not record the failure: Error: table gone']);
  });
});
