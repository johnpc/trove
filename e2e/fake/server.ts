/**
 * Fake Trove backend for acceptance tests: a loopback-only HTTP server that
 * speaks enough Cognito (sign-in) and AppSync (list/get/update) for the app to
 * run end to end with zero AWS. Seeded from the same fixtures as the real seed.
 *
 *   npx tsx e2e/fake/server.ts          # http://127.0.0.1:8097
 *   POST /__reset                        # back to the seeded state
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { handleCognito, type Account } from './cognito';
import { handleGraphql } from './graphql';
import { parseJsonObject, str } from './json';
import { subFromToken } from './jwt';
import { createStore } from './store';

export const FAKE_PORT = Number(process.env.E2E_FAKE_PORT ?? 8097);
export const FAKE_ACCOUNT: Account = {
  sub: 'fake-user-0001',
  email: process.env.TEST_USERNAME ?? 'e2e@trove.fake',
  password: process.env.TEST_PASSWORD ?? 'Trove-fake-password-1!',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};

const readBody = (req: IncomingMessage) =>
  new Promise<string>((resolve) => {
    let text = '';
    req.on('data', (chunk: Buffer) => (text += chunk.toString()));
    req.on('end', () => resolve(text));
  });

const send = (res: ServerResponse, status: number, body: object, type = 'application/json') => {
  res.writeHead(status, { ...CORS, 'Content-Type': type });
  res.end(JSON.stringify(body));
};

/** A stand-in file for an attachment link: a real PNG for images, text otherwise. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
function sendAttachment(res: ServerResponse, name: string) {
  const image = /\.(png|jpe?g|gif)$/i.test(name);
  res.writeHead(200, {
    ...CORS,
    'Content-Type': image ? 'image/png' : 'text/plain; charset=utf-8',
    'Content-Disposition': `inline; filename="${name}"`,
  });
  res.end(image ? PIXEL : `${name}\n\nThis stands in for the attachment in the fake backend.`);
}

export function createFakeServer(account: Account = FAKE_ACCOUNT, port = FAKE_PORT) {
  const origin = `http://127.0.0.1:${port}`;
  let store = createStore(account.sub, origin);
  return createServer(async (req, res) => {
    const url = req.url ?? '/';
    if (req.method === 'OPTIONS') return send(res, 204, {});
    if (url === '/health') return send(res, 200, { ok: true });
    if (url.startsWith('/__html/')) {
      const html = store.atProvider[decodeURIComponent(url.slice('/__html/'.length))];
      res.writeHead(html ? 200 : 404, { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(html ?? '');
    }
    if (url.startsWith('/__attachment/'))
      return sendAttachment(res, decodeURIComponent(url.slice('/__attachment/'.length)));
    if (url === '/__reset') {
      store = createStore(account.sub, origin);
      return send(res, 200, { reset: true });
    }
    const body = parseJsonObject(await readBody(req));
    if (url === '/cognito') {
      const reply = handleCognito(String(req.headers['x-amz-target'] ?? ''), body, account);
      return send(res, reply.status, reply.body, 'application/x-amz-json-1.1');
    }
    if (url === '/graphql') {
      const owner = subFromToken(String(req.headers.authorization ?? '').replace(/^Bearer /, ''));
      if (!owner) return send(res, 401, { errors: [{ message: 'Unauthorized' }] });
      return send(
        res,
        200,
        handleGraphql(
          str(body.query),
          parseJsonObject(JSON.stringify(body.variables ?? {})),
          owner,
          store,
        ),
      );
    }
    send(res, 404, { error: 'not found' });
  });
}

if (process.argv[1]?.endsWith('server.ts')) {
  createFakeServer().listen(FAKE_PORT, '127.0.0.1', () => {
    console.log(`fake trove backend on http://127.0.0.1:${FAKE_PORT} (user ${FAKE_ACCOUNT.email})`);
  });
}
