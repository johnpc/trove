import { describe, it, expect, vi } from 'vitest';
import { gmailProvider } from './gmail';
import { RateLimited } from './gmailTypes';
import { exchangeCode, refreshAccessToken } from './gmailAuth';
import { bodyOf, htmlOf, toIncoming } from './gmailMessage';

const b64 = (s: string) => Buffer.from(s).toString('base64url');
const msg = (id: string, over: object = {}) => ({
  id,
  threadId: `t-${id}`,
  snippet: 'Hi there',
  labelIds: ['INBOX', 'UNREAD'],
  internalDate: '1700000000000',
  payload: {
    mimeType: 'multipart/alternative',
    headers: [
      { name: 'From', value: 'Mom <mom@family.demo>' },
      { name: 'Subject', value: 'Photos' },
      { name: 'Message-ID', value: '<g1@mail>' },
    ],
    parts: [{ mimeType: 'text/html', body: { data: b64('<p>Hello <b>you</b></p>') } }],
  },
  ...over,
});

describe('toIncoming / bodyOf', () => {
  it('maps headers, prefers text/plain, falls back to html text, and reads UNREAD as unseen', () => {
    const m = toIncoming(msg('1'));
    expect(m.threadId).toBe('t-1');
    expect(m.messageId).toBe('<g1@mail>');
    expect(m).toMatchObject({
      externalId: '1',
      fromName: 'Mom',
      fromAddress: 'mom@family.demo',
      subject: 'Photos',
      snippet: 'Hi there',
      body: 'Hello you',
      read: false,
      messageId: '<g1@mail>',
      threadId: 't-1',
    });
    expect(m.receivedAt).toBe('2023-11-14T22:13:20.000Z');
    expect(bodyOf({ mimeType: 'text/plain', body: { data: b64('plain') } })).toBe('plain');
    expect(bodyOf(undefined)).toBe('');
    expect(toIncoming(msg('2', { labelIds: ['INBOX'], snippet: '' })).read).toBe(true);
    expect(toIncoming(msg('3', { payload: { headers: [] } })).subject).toBe('(no subject)');
  });

  it("peels the subject off Gmail's snippet, and builds one from the body when nothing is left", () => {
    const amazon = msg('6', {
      snippet: 'Delivered 1 item: Appliances',
      payload: {
        mimeType: 'text/plain',
        headers: [{ name: 'Subject', value: 'Delivered 1 item: Appliances' }],
        body: {
          data: b64('Delivered 1 item: Appliances. Your package was left at the front door.'),
        },
      },
    });
    expect(toIncoming(amazon).snippet).toBe('Your package was left at the front door.');
  });

  it("decodes Gmail's escaped snippet and passes over a placeholder one", () => {
    expect(toIncoming(msg('4', { snippet: 'I&#39;m here' })).snippet).toBe("I'm here");
    const xfinity = msg('5', {
      snippet: 'undefined',
      payload: {
        mimeType: 'multipart/alternative',
        headers: [{ name: 'Subject', value: 'Your bill' }],
        parts: [
          { mimeType: 'text/plain', body: { data: b64('undefined') } },
          { mimeType: 'text/html', body: { data: b64('<p>Your balance is $80.</p>') } },
        ],
      },
    });
    expect(toIncoming(xfinity)).toMatchObject({
      snippet: 'Your balance is $80.',
      body: 'Your balance is $80.',
    });
  });

  it('carries the mailing-list way out, when the sender gave one', () => {
    const listed = toIncoming(
      msg('4', {
        payload: {
          headers: [
            { name: 'From', value: 'News <n@list.example>' },
            {
              name: 'List-Unsubscribe',
              value: '<mailto:leave@list.example>, <https://list.example/u>',
            },
            { name: 'List-Unsubscribe-Post', value: 'List-Unsubscribe=One-Click' },
          ],
        },
      }),
    );
    expect(listed.unsubscribe).toBe('<mailto:leave@list.example>, <https://list.example/u>');
    expect(listed.unsubscribePost).toBe('List-Unsubscribe=One-Click');
    expect(toIncoming(msg('1')).unsubscribe).toBeNull();
  });

  it('keeps the sender HTML part as written, and null when there is none', () => {
    expect(toIncoming(msg('1')).bodyHtml).toBe('<p>Hello <b>you</b></p>');
    expect(htmlOf({ mimeType: 'text/plain', body: { data: b64('plain') } })).toBeNull();
    expect(htmlOf(undefined)).toBeNull();
  });
});

function fakeFetch(routes: Record<string, object | (() => object)>) {
  const calls: { url: string; body?: string }[] = [];
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body as string | undefined });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (!key) return new Response('nope', { status: 404 });
    const v = routes[key];
    return new Response(JSON.stringify(typeof v === 'function' ? v() : v), { status: 200 });
  });
  return { f: f as typeof fetch, calls };
}

describe('gmailProvider', () => {
  it('first pull lists the inbox, incremental pull uses history, archive/restore modify labels', async () => {
    const { f, calls } = fakeFetch({
      '/profile': { historyId: '900' },
      '/messages?labelIds=INBOX': { messages: [{ id: 'a' }] },
      '/history?': {
        history: [{ messagesAdded: [{ message: { id: 'b' } }, { message: { id: 'b' } }] }],
      },
      '/messages/a?': msg('a'),
      '/messages/b?': msg('b'),
      '/messages/a/modify': {},
      '/messages/b/modify': {},
      '/messages?labelIds=SENT': { messages: [{ id: 's1' }] },
      '/messages/s1?': {
        id: 's1',
        payload: {
          headers: [
            { name: 'To', value: 'Dana <dana@x.io>, dana@x.io' },
            { name: 'Cc', value: 'bob@y.io' },
          ],
        },
      },
    });
    const p = gmailProvider('tok', f);
    const first = await p.pullInbox(null, new Set());
    expect(first.cursor).toBe('900');
    expect(first.messages.map((m) => m.externalId)).toEqual(['a']);
    const inc = await p.pullInbox('800', new Set());
    expect(inc.messages.map((m) => m.externalId)).toEqual(['b']);
    expect(await p.sentRecipients()).toEqual([
      { address: 'dana@x.io', name: 'Dana' },
      { address: 'bob@y.io', name: 'bob' },
    ]);
    await p.archive(['a']);
    await p.restore(['b']);
    await p.markRead(['a'], true, { archived: false, folder: null });
    await p.markRead(['b'], false, { archived: false, folder: null });
    const modifies = calls.filter((c) => c.url.includes('/modify')).map((c) => c.body);
    expect(modifies).toContain(JSON.stringify({ addLabelIds: [], removeLabelIds: ['UNREAD'] }));
    expect(modifies).toContain(JSON.stringify({ addLabelIds: ['UNREAD'], removeLabelIds: [] }));
    expect(calls.find((c) => c.url.includes('/messages/a/modify'))?.body).toBe(
      JSON.stringify({ addLabelIds: [], removeLabelIds: ['INBOX'] }),
    );
    expect(calls.find((c) => c.url.includes('/messages/b/modify'))?.body).toBe(
      JSON.stringify({ addLabelIds: ['INBOX'], removeLabelIds: [] }),
    );
    expect(calls.every((c) => c.url.startsWith('https://gmail.googleapis.com/'))).toBe(true);
  });
  it('falls back to a recent-inbox list when the history cursor is stale, and surfaces API errors', async () => {
    const { f } = fakeFetch({
      '/profile': { historyId: '1' },
      '/messages?labelIds=INBOX': { messages: [{ id: 'a' }] },
      '/messages/a?': msg('a'),
    });
    const p = gmailProvider('tok', f);
    expect((await p.pullInbox('stale', new Set())).messages).toHaveLength(1);
    const bad = gmailProvider(
      'tok',
      vi.fn(async () => new Response('denied', { status: 403 })) as typeof fetch,
    );
    await expect(bad.pullInbox(null, new Set())).rejects.toThrow('Gmail 403');
  });
  it('exchanges codes and refreshes access tokens against the token endpoint', async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push(`${url} ${init?.body}`);
        return new Response(JSON.stringify({ access_token: 'at', refresh_token: 'rt' }));
      }),
    );
    const app = { clientId: 'cid', clientSecret: 'sec' };
    expect((await exchangeCode(app, 'code1', 'https://x/cb')).refresh_token).toBe('rt');
    expect(await refreshAccessToken(app, 'rt')).toBe('at');
    expect(calls[0]).toContain('grant_type=authorization_code');
    expect(calls[1]).toContain('grant_type=refresh_token');
    vi.unstubAllGlobals();
  });
});

describe('gmailProvider · folders', () => {
  it("lists only the user's labels and moves by swapping labels", async () => {
    const { f, calls } = fakeFetch({
      '/labels': {
        labels: [
          { id: 'INBOX', name: 'INBOX', type: 'system' },
          { id: 'Label_7', name: 'Receipts', type: 'user' },
        ],
      },
      '/messages/a/modify': {},
    });
    const p = gmailProvider('tok', f);
    expect(await p.folders()).toEqual([
      { id: 'SENT', name: 'Sent', role: 'sent' },
      { id: 'Label_7', name: 'Receipts' },
    ]);
    await p.move(['a'], null, 'Label_7');
    expect(calls.find((c) => c.url.includes('/messages/a/modify'))?.body).toBe(
      JSON.stringify({ addLabelIds: ['Label_7'], removeLabelIds: ['INBOX'] }),
    );
    await p.move(['a'], 'Label_7', null);
    expect(calls.filter((c) => c.url.includes('/modify')).at(-1)?.body).toBe(
      JSON.stringify({ addLabelIds: ['INBOX'], removeLabelIds: ['Label_7'] }),
    );
  });
});

describe('gmailProvider · inbox read states', () => {
  it('reads two id lists, paging, and reports read = in INBOX but not UNREAD', async () => {
    const { f, calls } = fakeFetch({
      '/messages?labelIds=INBOX&labelIds=UNREAD': { messages: [{ id: 'b' }] },
      '/messages?labelIds=INBOX&maxResults=500&pageToken=p2': { messages: [{ id: 'c' }] },
      '/messages?labelIds=INBOX&maxResults=500': {
        messages: [{ id: 'a' }, { id: 'b' }],
        nextPageToken: 'p2',
      },
    });
    const states = await gmailProvider('tok', f).inboxReadStates();
    expect([...states]).toEqual([
      ['a', true],
      ['b', false],
      ['c', true],
    ]);
    expect(calls.filter((x) => x.url.includes('/messages?')).length).toBe(3);
  });
});

describe('gmailProvider · pulling a label', () => {
  it('first pull lists the label, later pulls ask its history', async () => {
    const { f, calls } = fakeFetch({
      '/profile': { historyId: '900' },
      '/messages?labelIds=Label_7&maxResults=10': { messages: [{ id: 'a' }] },
      '/messages/a?': msg('a'),
      '/history?': { history: [{ messagesAdded: [{ message: { id: 'a' } }] }] },
    });
    const p = gmailProvider('tok', f);
    const first = await p.pullFolder('Label_7', null);
    expect(first.messages.map((m) => m.externalId)).toEqual(['a']);
    expect(first.cursor).toBe('900');
    await p.pullFolder('Label_7', '800');
    expect(calls.some((c) => c.url.includes('labelId=Label_7'))).toBe(true);
  });
});

describe('gmailProvider · over quota', () => {
  it('a quota 403 (and a 429) is RateLimited, other errors are not', async () => {
    const quota = {
      error: { code: 403, message: "Quota exceeded for quota metric 'Total Query Cost'" },
    };
    const over = vi.fn(async () => new Response(JSON.stringify(quota), { status: 403 }));
    await expect(gmailProvider('tok', over as typeof fetch).folders()).rejects.toBeInstanceOf(
      RateLimited,
    );
    const denied = vi.fn(async () => new Response('{"error":{"code":403}}', { status: 403 }));
    const e = await gmailProvider('tok', denied as typeof fetch)
      .folders()
      .catch((x) => x);
    expect(e).toBeInstanceOf(Error);
    expect(e).not.toBeInstanceOf(RateLimited);
  });
});

describe('gmailProvider · nothing lost on the way in', () => {
  it('walks every history page before moving the cursor', async () => {
    const { f } = fakeFetch({
      '/profile': { historyId: '900' },
      '/history?startHistoryId=800&historyTypes=messageAdded&labelId=INBOX&maxResults=500&pageToken=p2':
        {
          history: [{ messagesAdded: [{ message: { id: 'c' } }] }],
        },
      '/history?': {
        history: [{ messagesAdded: [{ message: { id: 'b' } }] }],
        nextPageToken: 'p2',
      },
      '/messages/b?': msg('b'),
      '/messages/c?': msg('c'),
    });
    const inc = await gmailProvider('tok', f).pullInbox('800', new Set());
    expect(inc.messages.map((m) => m.externalId)).toEqual(['b', 'c']);
  });

  it('a stale cursor pages the inbox back to mail already held, not just the newest few', async () => {
    const { f } = fakeFetch({
      '/profile': { historyId: '900' },
      '/history?': () => {
        throw new Error('Gmail 404: historyId too old');
      },
      '/messages?labelIds=INBOX&maxResults=50&pageToken=p2': {
        messages: [{ id: 'y' }, { id: 'old' }],
      },
      '/messages?labelIds=INBOX&maxResults=50': {
        messages: [{ id: 'n1' }, { id: 'n2' }],
        nextPageToken: 'p2',
      },
      '/messages/n1?': msg('n1'),
      '/messages/n2?': msg('n2'),
      '/messages/y?': msg('y'),
    });
    const out = await gmailProvider('tok', f).pullInbox('1', new Set(['old']));
    expect(out.messages.map((m) => m.externalId)).toEqual(['n1', 'n2', 'y']);
  });

  it('a quota refusal during history is reported, not turned into fifty more fetches', async () => {
    const quota = { error: { code: 403, message: 'Quota exceeded for quota metric' } };
    const f = vi.fn(async (url: string) =>
      url.includes('/history?')
        ? new Response(JSON.stringify(quota), { status: 403 })
        : new Response(JSON.stringify({ historyId: '9' }), { status: 200 }),
    ) as typeof fetch;
    await expect(gmailProvider('tok', f).pullInbox('1', new Set())).rejects.toBeInstanceOf(
      RateLimited,
    );
  });
});
