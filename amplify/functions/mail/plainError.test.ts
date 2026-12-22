import { describe, expect, it } from 'vitest';
import { describeError, plainError, type ImapFailure } from './plainError';

describe('plainError', () => {
  it("keeps Gmail's one useful line", () => {
    expect(
      plainError(
        'Gmail 400: {"error":"invalid_grant","error_description":"Token has been expired or revoked."}',
      ),
    ).toBe('Gmail 400: Token has been expired or revoked.');
    expect(plainError('plain words')).toBe('plain words');
  });
});

describe('describeError', () => {
  it("adds the IMAP server's reason and the command to imapflow's bare 'Command failed'", () => {
    const e: ImapFailure = Object.assign(new Error('Command failed'), {
      responseText: '[AUTHENTICATIONFAILED] Authentication failed.',
      executedCommand: 'A3 LOGIN "me" "***"',
    });
    expect(describeError(e)).toBe(
      'Command failed: [AUTHENTICATIONFAILED] Authentication failed. (LOGIN)',
    );
    const fetch: ImapFailure = Object.assign(new Error('Command failed'), {
      responseText: 'Some messages could not be FETCHed (Failure)',
      executedCommand: 'A9 UID FETCH 1:* (UID FLAGS BODY.PEEK[])',
    });
    expect(describeError(fetch)).toBe(
      'Command failed: Some messages could not be FETCHed (Failure) (UID FETCH)',
    );
  });

  it('falls back to the message, and still reduces Gmail JSON', () => {
    expect(describeError(new Error('boom'))).toBe('boom');
    expect(describeError('Gmail 403: {"error":{"message":"Mail service not enabled"}}')).toBe(
      'Gmail 403: Mail service not enabled',
    );
    expect(describeError(Object.assign(new Error('x'), { command: 'SELECT' }))).toBe('x (SELECT)');
  });
});
