/** One GraphQL call to Trove's AppSync API with the account's token. */
interface GqlError {
  message: string;
}

/** What a query takes: ids, words, flags, a patch or a filter of them. */
type Scalar = string | number | boolean | null | undefined;
type JsonLike = Scalar | JsonLike[] | { [key: string]: JsonLike };
type Vars = Record<string, JsonLike>;

export type Gql = <T>(query: string, variables?: Vars) => Promise<T>;

export function gqlClient(
  url: string,
  token: () => Promise<string>,
  fetchImpl: typeof fetch = fetch,
): Gql {
  return async <T>(query: string, variables: Vars = {}) => {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: await token() },
      body: JSON.stringify({ query, variables }),
    });
    const body = (await res.json()) as { data?: T; errors?: GqlError[] };
    if (!res.ok || body.errors?.length)
      throw new Error(
        (body.errors ?? [{ message: `HTTP ${res.status}` }]).map((e) => e.message).join('; '),
      );
    return body.data as T;
  };
}
