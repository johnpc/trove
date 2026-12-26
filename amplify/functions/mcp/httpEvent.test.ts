import { describe, expect, it } from 'vitest';
import {
  formOf,
  isUrlEvent,
  json,
  originOf,
  toRequest,
  toResult,
  type UrlEvent,
} from './httpEvent';

const event = (over: Partial<UrlEvent> = {}): UrlEvent => ({
  requestContext: {
    http: { method: 'POST', path: '/token' },
    domainName: 'abc.lambda-url.us-west-2.on.aws',
  },
  rawPath: '/token',
  rawQueryString: 'a=1',
  headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: 'Bearer t' },
  body: 'grant_type=refresh_token&refresh_token=r1',
  ...over,
});

describe('httpEvent', () => {
  it('tells a Function URL event from an AppSync one', () => {
    expect(isUrlEvent(event())).toBe(true);
    expect(isUrlEvent({ arguments: {}, identity: {} })).toBe(false);
  });

  it('becomes a Request with the public origin, query, headers and body', async () => {
    const req = toRequest(event());
    expect(originOf(event())).toBe('https://abc.lambda-url.us-west-2.on.aws');
    expect(req.url).toBe('https://abc.lambda-url.us-west-2.on.aws/token?a=1');
    expect(req.method).toBe('POST');
    expect(req.headers.get('authorization')).toBe('Bearer t');
    expect(await formOf(req)).toEqual({ grant_type: 'refresh_token', refresh_token: 'r1' });
    const b64 = toRequest(
      event({ body: Buffer.from('x=1').toString('base64'), isBase64Encoded: true }),
    );
    expect(await b64.text()).toBe('x=1');
    expect(
      toRequest(
        event({
          requestContext: { http: { method: 'GET', path: '/' }, domainName: 'h' },
          body: undefined,
        }),
      ).body,
    ).toBeNull();
  });

  it('reads a JSON body as a form too, and turns a Response into the URL reply', async () => {
    const req = new Request('https://h/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ grant_type: 'x', n: 1 }),
    });
    expect(await formOf(req)).toEqual({ grant_type: 'x', n: '1' });
    const out = await toResult(json(201, { ok: true }, { 'x-extra': 'y' }));
    expect(out).toEqual({
      statusCode: 201,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-extra': 'y' },
      body: '{"ok":true}',
    });
  });
});
