import { describe, expect, it } from 'vitest';
import {
  decodeFiles,
  encodeFiles,
  fileKey,
  filesProblem,
  totalSize,
  type OutgoingFile,
} from './outgoingFiles';

const f = (over: Partial<OutgoingFile> = {}): OutgoingFile => ({
  key: 'outgoing/{entity_id}/d1/1-a.txt',
  name: 'a.txt',
  mime: 'text/plain',
  size: 10,
  ...over,
});

describe('outgoingFiles', () => {
  it('round-trips through the draft field and reads junk as none', () => {
    expect(decodeFiles(encodeFiles([f()]))).toEqual([f()]);
    expect(encodeFiles([])).toBe('');
    expect(decodeFiles('')).toEqual([]);
    expect(decodeFiles('nope')).toEqual([]);
    expect(decodeFiles('[{"name":1}]')).toEqual([]);
  });

  it('adds the sizes up and says when they are over what mail carries', () => {
    expect(totalSize([f({ size: 5 }), f({ size: 7 })])).toBe(12);
    expect(filesProblem([f()])).toBeNull();
    expect(filesProblem([f({ size: 21 * 1024 * 1024 })])).toBe(
      'Those files are 1 MB over what mail can carry.',
    );
  });

  it('keys a file under the draft, with a safe name', () => {
    expect(fileKey('d1', 'my notes (final).pdf', 1764600000000)).toBe(
      'outgoing/{entity_id}/d1/1764600000000-my_notes_final_.pdf',
    );
  });
});
