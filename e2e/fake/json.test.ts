import { describe, it, expect } from 'vitest';
import { obj, parseJsonObject, str } from './json';

describe('fake json boundary', () => {
  it('parses objects and rejects everything else', () => {
    expect(parseJsonObject('')).toEqual({});
    expect(parseJsonObject('{"a":1}')).toEqual({ a: 1 });
    expect(parseJsonObject('[1]')).toEqual({});
    expect(parseJsonObject('null')).toEqual({});
  });

  it('narrows with str/obj', () => {
    expect(str('x')).toBe('x');
    expect(str(3)).toBe('');
    expect(obj({ a: 1 })).toEqual({ a: 1 });
    expect(obj([1])).toEqual({});
    expect(obj(undefined)).toEqual({});
  });
});
