import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';

vi.mock('./folderApi', () => ({
  useFolders: () => ({
    data: [
      { mailboxId: 'mb1', externalId: 'SENT', name: 'Sent', role: 'sent' },
      { mailboxId: 'mb1', externalId: 'Receipts', name: 'Receipts', role: null },
    ],
  }),
}));
vi.mock('../settings/mailboxApi', () => ({
  useMailboxes: () => ({ data: [{ id: 'mb1', address: 'me@trove.demo' }] }),
}));

import { useAddressee } from './useAddressee';

describe('useAddressee', () => {
  it('names the recipient for a row in the Sent folder, nothing elsewhere', () => {
    const { result } = renderHook(() => useAddressee());
    const sent = makeMessage({
      mailboxId: 'mb1',
      folder: 'SENT',
      to: 'Mom <mom@family.demo>, me@trove.demo',
    });
    expect(result.current(sent)).toBe('To Mom');
    expect(result.current(makeMessage({ mailboxId: 'mb1', folder: 'Receipts' }))).toBeNull();
    expect(result.current(makeMessage({ mailboxId: 'mb1', folder: null }))).toBeNull();
    expect(result.current(makeMessage({ mailboxId: 'mb1', folder: 'SENT', to: null }))).toBe(
      'To nobody',
    );
  });
});
