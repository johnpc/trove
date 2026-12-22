import { describe, expect, it } from 'vitest';
import { gmailQuery, imapTextQuery, mentionsAll, searchWords } from './searchWords';

describe('searchWords', () => {
  it('lower-cases, drops blanks and repeats, keeps the order typed, caps at six', () => {
    expect(searchWords('  Grandma   PIE grandma ')).toEqual(['grandma', 'pie']);
    expect(searchWords('a b c d e f g h')).toHaveLength(6);
    expect(searchWords('   ')).toEqual([]);
  });

  it('asks Gmail for the words, outside spam, trash and drafts', () => {
    expect(gmailQuery(['grandma', 'pie'])).toBe('grandma pie -in:spam -in:trash -in:drafts');
  });

  // imapflow's compiler (checked by hand) turns this nesting into
  // `TEXT grandma TEXT pie TEXT recipe`: one ANDed TEXT term per word.
  it('nests one IMAP TEXT term per word', () => {
    expect(imapTextQuery(['pie'])).toEqual({ text: 'pie' });
    expect(imapTextQuery(['grandma', 'pie', 'recipe'])).toEqual({
      text: 'grandma',
      or: [{ text: 'pie', or: [{ text: 'recipe' }] }],
    });
  });

  it('mentionsAll wants every word, any case', () => {
    expect(mentionsAll("Grandma's PIE recipe", ['grandma', 'pie'])).toBe(true);
    expect(mentionsAll('pie', ['grandma', 'pie'])).toBe(false);
  });
});
