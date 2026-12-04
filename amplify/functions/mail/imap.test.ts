import { describe, it, expect } from 'vitest';
import { imapProvider } from './imap';
import { withSession, type ImapSession, type ImapFetched } from './imapSession';
import { parseRaw } from './parseRaw';

const raw = (id: string, from: string, subject: string, text: string) =>
  Buffer.from(
    `Message-ID: <${id}>\r\nFrom: ${from}\r\nTo: me@x.io\r\nSubject: ${subject}\r\nDate: Tue, 14 Nov 2023 22:13:20 +0000\r\nContent-Type: text/plain\r\n\r\n${text}\r\n`,
  );

function fakeSession(
  over: Partial<ImapSession> & {
    inbox?: ImapFetched[];
    sent?: ImapFetched[];
    folders?: string[];
  } = {},
): ImapSession & { log: string[] } {
  const log: string[] = [];
  let current = 'INBOX';
  const inbox = over.inbox ?? [];
  const sent = over.sent ?? [];
  return {
    log,
    connect: async () => void log.push('connect'),
    logout: async () => void log.push('logout'),
    list: async () =>
      (over.folders ?? ['INBOX', 'Sent Messages', 'Archive']).map((path) => ({ path })),
    mailboxOpen: async (path) => {
      current = path;
      log.push(`open ${path}`);
      return { exists: path === 'INBOX' ? inbox.length : sent.length };
    },
    fetchAll: async (range, _q, opts) => {
      log.push(`fetch ${current} ${range}${opts?.uid ? ' uid' : ''}`);
      return current === 'INBOX' ? inbox : sent;
    },
    search: async (q) => {
      log.push(`search ${current} ${q.header?.['message-id']}`);
      return q.header?.['message-id'] === '<a@x>' ? [7] : [];
    },
    messageMove: async (uids, dest) => {
      log.push(`move ${uids.join(',')} -> ${dest}`);
      return {};
    },
    append: async (path) => {
      log.push(`append ${path}`);
      return {};
    },
    messageFlagsAdd: async (uids, flags) => {
      log.push(`+flags ${uids.join(',')} ${flags.join(',')}`);
      return true;
    },
    messageFlagsRemove: async (uids, flags) => {
      log.push(`-flags ${uids.join(',')} ${flags.join(',')}`);
      return true;
    },
    ...over,
  };
}

describe('parseRaw', () => {
  it('maps a raw RFC 822 message, using Message-ID as the external id and \\Seen as seen', async () => {
    const m = await parseRaw(
      5,
      raw('a@x', '"Mom" <Mom@Family.demo>', 'Photos', 'Finally got them.'),
      new Set(['\\Seen']),
    );
    expect(m).toMatchObject({
      externalId: '<a@x>',
      fromName: 'Mom',
      fromAddress: 'mom@family.demo',
      subject: 'Photos',
      body: 'Finally got them.',
      read: true,
      messageId: '<a@x>',
      threadId: null,
    });
    expect(m.receivedAt).toBe('2023-11-14T22:13:20.000Z');
    const listed = await parseRaw(
      10,
      Buffer.from(
        'From: n@list.example\r\nList-Unsubscribe: <https://list.example/u>\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n\r\nhi',
      ),
      undefined,
    );
    expect(listed.unsubscribe).toBe('<https://list.example/u>');
    expect(listed.unsubscribePost).toBe('List-Unsubscribe=One-Click');
    const bare = await parseRaw(9, Buffer.from('From: x@y.io\r\n\r\nhi'), undefined);
    expect(bare.unsubscribe).toBeNull();
    expect(bare.externalId).toBe('uid:9');
    expect(bare.subject).toBe('(no subject)');
    expect(bare.read).toBe(false);
    expect(m.bodyHtml).toBeNull();
  });

  it('reads the HTML part when the plain part is a literal "undefined" (Xfinity)', async () => {
    const mime = [
      'From: Xfinity <online@account.xfinity.com>',
      'Subject: Your bill is available to view online',
      'Message-ID: <bill@xfinity>',
      'Content-Type: multipart/alternative; boundary="b"',
      '',
      '--b',
      'Content-Type: text/plain',
      '',
      'undefined',
      '--b',
      'Content-Type: text/html',
      '',
      '<p>Hi John, your bill for December is $80.</p>',
      '--b--',
      '',
    ].join('\r\n');
    const m = await parseRaw(11, Buffer.from(mime), undefined);
    expect(m.body).toBe('Hi John, your bill for December is $80.');
    expect(m.snippet).toBe('Hi John, your bill for December is $80.');
  });

  it('keeps an HTML part as written and still reads the text alongside it', async () => {
    const source = Buffer.from(
      'Message-ID: <h@x>\r\nFrom: N <n@x.io>\r\nSubject: Sale\r\n' +
        'Content-Type: text/html; charset=utf-8\r\n\r\n<p>Sale <b>today</b></p>\r\n',
    );
    const m = await parseRaw(11, source, undefined);
    expect(m.bodyHtml).toContain('<b>today</b>');
    expect(m.body).toContain('Sale today');
  });
});

describe('imapProvider', () => {
  const inbox: ImapFetched[] = [
    { uid: 3, flags: new Set(), source: raw('a@x', 'A <a@x.io>', 'one', 'first') },
    { uid: 4, flags: new Set(['\\Seen']), source: raw('b@x', 'B <b@x.io>', 'two', 'second') },
  ];
  it('first pull takes the recent inbox, incremental pull only UIDs above the cursor, and always logs out', async () => {
    const s = fakeSession({ inbox });
    const p = imapProvider(() => s);
    const first = await p.pullInbox(null, new Set());
    expect(first.messages.map((m) => m.externalId)).toEqual(['<a@x>', '<b@x>']);
    expect(first.cursor).toBe('4');
    const inc = await p.pullInbox('3', new Set());
    expect(inc.messages.map((m) => m.externalId)).toEqual(['<b@x>']);
    expect(s.log.filter((l) => l === 'logout')).toHaveLength(2);
    expect(s.log).toContain('fetch INBOX 4:* uid');
  });
  it('reads sent recipients from the first sent folder that exists, deduplicated', async () => {
    const sent: ImapFetched[] = [
      {
        uid: 1,
        envelope: { to: [{ name: 'Dana', address: 'Dana@x.io' }], cc: [{ address: 'bob@y.io' }] },
      },
      { uid: 2, envelope: { to: [{ address: 'dana@x.io' }] } },
    ];
    const p = imapProvider(() => fakeSession({ sent }));
    expect(await p.sentRecipients()).toEqual([
      { address: 'dana@x.io', name: 'Dana' },
      { address: 'bob@y.io', name: null },
    ]);
    expect(await imapProvider(() => fakeSession({ folders: ['INBOX'] })).sentRecipients()).toEqual(
      [],
    );
  });
  it('archives by moving matching Message-IDs out of INBOX and restores by moving them back', async () => {
    const s = fakeSession({ inbox });
    const p = imapProvider(() => s);
    await p.archive(['<a@x>', '<missing@x>']);
    expect(s.log).toContain('move 7 -> Archive');
    await p.restore(['<a@x>']);
    expect(s.log.filter((l) => l.startsWith('move'))).toEqual([
      'move 7 -> Archive',
      'move 7 -> INBOX',
    ]);
  });
  it('withSession logs out even when the body throws', async () => {
    const s = fakeSession();
    await expect(
      withSession(
        () => s,
        async () => {
          throw new Error('boom');
        },
      ),
    ).rejects.toThrow('boom');
    expect(s.log).toEqual(['connect', 'logout']);
  });

  it('marks read / unread by flagging the matching INBOX uids; unknown ids do nothing', async () => {
    const s = fakeSession({
      inbox: [{ uid: 7, flags: new Set(), source: raw('a@x', 'A <a@x.io>', 'one', 'first') }],
    });
    const p = imapProvider(() => s);
    await p.markRead(['<a@x>'], true, { archived: false, folder: null });
    await p.markRead(['<a@x>'], false, { archived: false, folder: null });
    await p.markRead(['<missing@x>'], true, { archived: false, folder: null });
    expect(s.log.filter((l) => l.includes('flags'))).toEqual([
      '+flags 7 \\Seen',
      '-flags 7 \\Seen',
    ]);
  });

  it('flags an archived or filed message in the folder the provider has it in', async () => {
    const s = fakeSession({
      inbox: [{ uid: 7, flags: new Set(), source: raw('a@x', 'A <a@x.io>', 'one', 'first') }],
    });
    const p = imapProvider(() => s);
    await p.markRead(['<a@x>'], true, { archived: true, folder: null });
    expect(s.log).toContain('open Archive');
    await p.markRead(['<a@x>'], true, { archived: false, folder: 'Receipts' });
    expect(s.log).toContain('open Receipts');
  });
});

describe('imapProvider · folders', () => {
  it("lists the user's own folders, skipping system and special-use ones, and moves between them", async () => {
    const s = fakeSession({
      inbox: [{ uid: 7, flags: new Set(), source: raw('a@x', 'A <a@x.io>', 'one', 'first') }],
      list: async () => [
        { path: 'INBOX' },
        { path: 'Sent Messages', specialUse: '\\Sent' },
        { path: 'Receipts' },
        { path: 'Travel/2026', name: '2026' },
        { path: '[Gmail]/Spam' },
        { path: 'Junk' },
      ],
    });
    const p = imapProvider(() => s);
    expect(await p.folders()).toEqual([
      { id: 'Sent Messages', name: 'Sent', role: 'sent' },
      { id: 'Receipts', name: 'Receipts' },
      { id: 'Travel/2026', name: '2026' },
    ]);
    await p.move(['<a@x>'], null, 'Receipts');
    expect(s.log).toContain('move 7 -> Receipts');
    await p.move(['<a@x>'], 'Receipts', null);
    expect(s.log).toContain('open Receipts');
    expect(s.log).toContain('move 7 -> INBOX');
  });
});

describe('imapProvider · inbox read states', () => {
  it('maps every INBOX message by Message-ID to its \\Seen flag', async () => {
    const s = fakeSession({
      inbox: [
        { uid: 3, flags: new Set(['\\Seen']), envelope: { messageId: '<a@x>' } },
        { uid: 4, flags: new Set(), envelope: { messageId: '<b@x>' } },
        { uid: 5, flags: new Set() },
      ],
    });
    const states = await imapProvider(() => s).inboxReadStates();
    expect([...states]).toEqual([
      ['<a@x>', true],
      ['<b@x>', false],
      ['uid:5', false],
    ]);
    expect(s.log).toContain('fetch INBOX 1:*'); // 3 messages: the window covers them all
  });
});

describe('imapProvider · pulling a folder', () => {
  it('opens that folder and reads above its own cursor', async () => {
    const s = fakeSession({
      inbox: [{ uid: 7, flags: new Set(), source: raw('a@x', 'A <a@x.io>', 'one', 'first') }],
    });
    const p = imapProvider(() => s);
    const out = await p.pullFolder('Receipts', '3');
    expect(s.log).toContain('open Receipts');
    expect(out.cursor).toBe('3');
  });
});
