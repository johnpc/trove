import { describe, expect, it, vi } from 'vitest';
import { onToast } from '../shell/toastBus';
import { copyAddress } from './copyAddress';

const write = vi.fn();
vi.mock('@capacitor/clipboard', () => ({
  Clipboard: { write: (o: { string: string }) => write(o) },
}));

describe('copyAddress', () => {
  it('says it copied, or that it could not', async () => {
    const toasts: string[] = [];
    const off = onToast((t) => toasts.push(t.message));
    write.mockResolvedValue(undefined);
    await copyAddress('a@b.io');
    write.mockImplementation(() => Promise.reject(new Error('denied')));
    await copyAddress('c@d.io');
    off();
    expect(toasts).toEqual(['Copied a@b.io', "Couldn't copy the address"]);
  });
});
