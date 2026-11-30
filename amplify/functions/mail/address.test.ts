import { describe, it, expect } from 'vitest';
import { htmlToText, parseAddress, parseAddressList, snippetOf } from './address';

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
