import { describe, expect, it, vi } from 'vitest';
import type { Client } from './data';
import type { FreshMail } from './fresh';
import { apnsFromEnv, notifyOwners } from './notifyOwners';

const now = new Date('2026-12-02T12:00:00Z');
const cfg = { key: 'k', keyId: 'K', teamId: 'T', topic: 'com.johncorser.trove', host: 'h' };
const mail = (id: string, over: Partial<FreshMail> = {}): FreshMail => ({
  id,
  owner: 'o',
  fromName: 'Mom',
  subject: 'Dinner?',
  kept: true,
  read: false,
  receivedAt: new Date(now.getTime() - 60_000).toISOString(),
  ...over,
});

function fakeClient(
  devices: { id: string; token: string; notify?: string | null; badge?: string | null }[],
) {
  const deleted: string[] = [];
  const client = {
    models: {
      PushDevice: {
        list: async () => ({ data: devices, nextToken: null }),
        delete: async ({ id }: { id: string }) => {
          deleted.push(id);
          return { errors: undefined };
        },
      },
      Mailbox: { listMailboxByOwner: async () => ({ data: [{ id: 'mb' }], nextToken: null }) },
      Message: {
        listMessageByMailboxId: async () => ({
          data: [
            { read: false, kept: true },
            { read: false, kept: false },
            { read: true, kept: true },
            { read: false, kept: true, archivedAt: 't' },
          ],
          nextToken: null,
        }),
      },
    },
  };
  return { client: client as never as Client, deleted };
}

describe('notifyOwners', () => {
  it('tells each device the way it asked, and forgets a token Apple says is gone', async () => {
    const { client, deleted } = fakeClient([
      { id: 'phone', token: 't1', notify: 'KEEPS', badge: 'KEEPS' },
      { id: 'old-ipad', token: 't2', notify: 'ALL', badge: 'ALL' },
    ]);
    const send = vi
      .fn()
      .mockResolvedValueOnce({ status: 200, reason: null })
      .mockResolvedValueOnce({ status: 410, reason: 'Unregistered' });
    const log: string[] = [];
    await notifyOwners(client, [mail('m1')], cfg, now, (s) => log.push(s), send);
    expect(send).toHaveBeenCalledTimes(2);
    // The badge counts the inbox: unread, not archived (2 unread, 1 of them kept).
    expect(send.mock.calls[0][2]).toMatchObject({
      alert: { title: 'Mom' },
      badge: 1,
      messageId: 'm1',
    });
    expect(send.mock.calls[1][2]).toMatchObject({ badge: 2 });
    expect(deleted).toEqual(['old-ipad']);
    expect(log).toEqual(['push phone: 200', 'push old-ipad: 410 Unregistered']);
  });

  it('sends nothing without a key, without news, or to a device that wants none', async () => {
    const send = vi.fn();
    const { client } = fakeClient([{ id: 'phone', token: 't1', notify: 'OFF', badge: 'OFF' }]);
    await notifyOwners(client, [mail('m1')], null, now, () => {}, send);
    await notifyOwners(client, [mail('m1', { read: true })], cfg, now, () => {}, send);
    await notifyOwners(client, [mail('m1')], cfg, now, () => {}, send);
    expect(send).not.toHaveBeenCalled();
  });

  it('a device row from before a choice reads as keeps only', async () => {
    const send = vi.fn().mockResolvedValue({ status: 200, reason: null });
    const { client } = fakeClient([{ id: 'phone', token: 't1', notify: null, badge: null }]);
    await notifyOwners(client, [mail('n', { kept: false })], cfg, now, () => {}, send);
    expect(send).not.toHaveBeenCalled(); // a newsletter, under keeps only
    await notifyOwners(client, [mail('k')], cfg, now, () => {}, send);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('a failed send is logged and never fails the sync', async () => {
    const send = vi.fn().mockRejectedValue(new Error('socket hang up'));
    const { client } = fakeClient([{ id: 'phone', token: 't1', notify: 'KEEPS', badge: 'KEEPS' }]);
    const log: string[] = [];
    await expect(
      notifyOwners(client, [mail('m1')], cfg, now, (s) => log.push(s), send),
    ).resolves.toBeUndefined();
    expect(log).toEqual(['push phone failed: socket hang up']);
  });
});

describe('apnsFromEnv', () => {
  it('needs the key, its id, the team and the topic; the host defaults to production', () => {
    const key = '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----';
    const env = { APNS_KEY: key, APNS_KEY_ID: 'K', APNS_TEAM_ID: 'T', APNS_TOPIC: 'x' };
    expect(apnsFromEnv(env)).toEqual({
      key,
      keyId: 'K',
      teamId: 'T',
      topic: 'x',
      host: 'api.push.apple.com',
    });
    expect(apnsFromEnv({ ...env, APNS_KEY: '' })).toBeNull();
    // An unresolved secret is a placeholder, not a key.
    expect(apnsFromEnv({ ...env, APNS_KEY: '<value will be resolved during runtime>' })).toBeNull();
    expect(apnsFromEnv({})).toBeNull();
  });
});
