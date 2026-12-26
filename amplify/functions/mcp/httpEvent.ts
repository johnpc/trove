/** A Lambda Function URL event as a Fetch Request, and a Response back as the
 * Function URL reply — so the OAuth routes and the MCP transport (which speaks
 * web-standard Request/Response) know nothing about Lambda. */
export interface UrlEvent {
  requestContext: { http: { method: string; path: string }; domainName: string };
  rawPath: string;
  rawQueryString?: string;
  headers: Record<string, string | undefined>;
  body?: string;
  isBase64Encoded?: boolean;
}
export interface UrlResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export const isUrlEvent = (e: object): e is UrlEvent =>
  'requestContext' in e && typeof (e as UrlEvent).requestContext?.http?.method === 'string';

/** The public origin a request arrived at: the issuer every URL is built on. */
export const originOf = (e: UrlEvent): string => `https://${e.requestContext.domainName}`;

export function toRequest(e: UrlEvent): Request {
  const url = `${originOf(e)}${e.rawPath}${e.rawQueryString ? `?${e.rawQueryString}` : ''}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(e.headers)) if (v !== undefined) headers.set(k, v);
  const method = e.requestContext.http.method;
  const body =
    e.body === undefined || method === 'GET' || method === 'HEAD'
      ? undefined
      : e.isBase64Encoded
        ? Buffer.from(e.body, 'base64')
        : e.body;
  return new Request(url, { method, headers, body });
}

export async function toResult(res: Response): Promise<UrlResult> {
  const headers: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    headers[k] = v;
  });
  return { statusCode: res.status, headers, body: await res.text() };
}

export const json = (status: number, body: object, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra },
  });

/** `application/x-www-form-urlencoded` or JSON, as a flat string map. */
export async function formOf(req: Request): Promise<Record<string, string>> {
  const text = await req.text();
  if ((req.headers.get('content-type') ?? '').includes('json')) {
    const parsed = JSON.parse(text || '{}') as Record<string, string | number | boolean>;
    return Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, String(v)]));
  }
  return Object.fromEntries(new URLSearchParams(text));
}
