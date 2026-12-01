import { describe, it, expect } from 'vitest';
import { batchArchive, inboxIdsBefore } from './gmailBefore';
import type { Call } from './gmail';

describe('inboxIdsBefore', () => {
  it('asks Gmail for the inbox before the cutoff in epoch seconds and walks every page', async () => {
    const calls: string[] = [];
    const call: Call = async <T>(path: string) => {
      calls.push(path);
      const page = path.includes('pageToken=p2')
        ? { messages: [{ id: 'c' }] }
        : { messages: [{ id: 'a' }, { id: 'b' }], nextPageToken: 'p2' };
      return page as T;
    };
    const ids = await inboxIdsBefore(call, '2026-11-23T00:00:00Z');
    expect(ids).toEqual(['a', 'b', 'c']);
    expect(calls[0]).toContain('labelIds=INBOX');
    expect(decodeURIComponent(calls[0])).toContain('in:inbox before:1795392000');
    expect(calls[1]).toContain('pageToken=p2');
  });

  it('an empty inbox is an empty list', async () => {
    const call: Call = async <T>() => ({}) as T;
    expect(await inboxIdsBefore(call, '2026-11-23T00:00:00Z')).toEqual([]);
  });
});

describe('batchArchive', () => {
  it('removes INBOX in batches of a thousand', async () => {
    const bodies: { ids: string[]; removeLabelIds: string[] }[] = [];
    const call: Call = async <T>(_path: string, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)));
      return {} as T;
    };
    await batchArchive(
      call,
      Array.from({ length: 1500 }, (_, i) => `m${i}`),
    );
    expect(bodies.map((b) => b.ids.length)).toEqual([1000, 500]);
    expect(bodies[0].removeLabelIds).toEqual(['INBOX']);
    await batchArchive(call, []);
    expect(bodies).toHaveLength(2);
  });
});
