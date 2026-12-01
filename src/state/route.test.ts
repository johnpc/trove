import { describe, it, expect } from 'vitest';
import { isEntryPath, redirectFor } from './route';

describe('route guard', () => {
  it('classifies entry paths', () => {
    expect(isEntryPath('/welcome')).toBe(true);
    expect(isEntryPath('/reset')).toBe(true);
    expect(isEntryPath('/inbox')).toBe(false);
  });

  it('sends signed-in users off entry screens and nobody else anywhere', () => {
    expect(redirectFor('authenticated', '/signin')).toBe('/inbox');
    // A phone opens on Mailboxes, Apple Mail's first screen.
    expect(redirectFor('authenticated', '/signin', true)).toBe('/mailboxes');
    // Where they left off wins, on any layout.
    expect(redirectFor('authenticated', '/signin', true, '/inbox?mailbox=b')).toBe(
      '/inbox?mailbox=b',
    );
    expect(redirectFor('authenticated', '/welcome', false, '/archive')).toBe('/archive');
    expect(redirectFor('authenticated', '/inbox')).toBeNull();
    expect(redirectFor('unauthenticated', '/settings')).toBeNull();
    expect(redirectFor('unauthenticated', '/welcome')).toBeNull();
    expect(redirectFor('loading', '/welcome')).toBeNull();
  });
});
