import { describe, it, expect } from 'vitest';
import { parseAddress, parseAddressList, previewOf, snippetOf } from './address';
import { htmlToText } from './plainText';

describe('parseAddress', () => {
  it('splits display name and address, lower-casing the address', () => {
    expect(parseAddress('"Priya N" <Priya@Acme.com>')).toEqual({
      name: 'Priya N',
      address: 'priya@acme.com',
    });
    expect(parseAddress('Mom <mom@family.demo>')).toEqual({
      name: 'Mom',
      address: 'mom@family.demo',
    });
  });
  it('falls back to the local part when there is no name, and survives junk', () => {
    expect(parseAddress('<sam@x.io>')).toEqual({ name: 'sam', address: 'sam@x.io' });
    expect(parseAddress('sam@x.io')).toEqual({ name: 'sam', address: 'sam@x.io' });
    expect(parseAddress(undefined)).toEqual({ name: '', address: '' });
  });
});

describe('parseAddressList', () => {
  it('handles commas inside quoted names and drops non-addresses', () => {
    expect(parseAddressList('"Kim, Dana" <dana@x.io>, bob@y.io, undisclosed-recipients:;')).toEqual(
      [
        { name: 'Kim, Dana', address: 'dana@x.io' },
        { name: 'bob', address: 'bob@y.io' },
      ],
    );
  });
});

describe('previewOf', () => {
  it('peels the sender, the subject and link boilerplate off the front of the body', () => {
    const body =
      'Tailscale Inc. (https://tailscale.com) Tailscale Inc. Your receipt #28 Receipt from Tailscale Inc. $5.00 Paid';
    expect(previewOf(body, { fromName: 'Tailscale Inc.', subject: 'Your receipt #28' })).toBe(
      'Receipt from Tailscale Inc. $5.00 Paid',
    );
    expect(previewOf('View this email in your browser. Hi John, only 24 days', {})).toBe(
      'Hi John, only 24 days',
    );
    // A body that IS only its subject previews as nothing: the row shows the
    // subject one line up, and the same words twice read as a bug (Dec 2026).
    expect(previewOf('Hello', { subject: 'Hello' })).toBe('');
    expect(previewOf('  Just the message.  ', { fromName: 'A' })).toBe('Just the message.');
    // A header line BEFORE the subject: everything through the subject is header.
    expect(
      previewOf('iTunes Connect Trove Mail 1.0 (2026) for iOS is now available to test. Hi John', {
        subject: 'Trove Mail 1.0 (2026) for iOS is now available to test.',
      }),
    ).toBe('Hi John');
    expect(previewOf('View this post on the web at https://x.y/z Dear reader', {})).toBe(
      'Dear reader',
    );
  });
});

describe('previewOf link noise', () => {
  it('drops inline links, the brackets they leave, and template tokens', () => {
    expect(
      previewOf(
        '( https://pcock.tv/x ) We updated our terms [https://c5.p.com/a] %opentrack% today',
        {},
      ),
    ).toBe('We updated our terms today');
  });

  it('drops ##template## tokens and an image label like "USPS Logo"', () => {
    expect(previewOf('##varLangText1## | ##varLangText2## Hi, your package', {})).toBe(
      'Hi, your package',
    );
    expect(previewOf('USPS Logo Hello, your item is out', {})).toBe('Hello, your item is out');
    expect(previewOf('Book lovers SuperSummary Logo Hi John', {})).toBe('Book lovers Hi John');
    expect(previewOf('We changed our logo today', {})).toBe('We changed our logo today');
    expect(previewOf("Learn what's changing. World of Hyatt Logo Suitcase Icon Hi John", {})).toBe(
      "Learn what's changing. Hi John",
    );
    expect(previewOf('https://only.a/link', {})).toBe('');
  });
});

describe('htmlToText / snippetOf', () => {
  it('strips markup, decodes entities and folds whitespace', () => {
    expect(htmlToText('<style>p{}</style><p>Hi &amp; bye</p><div>Next&nbsp;line</div>')).toBe(
      'Hi & bye\nNext line',
    );
  });
  it('snippet is one line, capped with an ellipsis', () => {
    expect(snippetOf('a\n b   c')).toBe('a b c');
    expect(snippetOf('x'.repeat(200), 10)).toBe('xxxxxxxxx…');
  });
});
