import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import type { Schema } from '../../data/resource';
import type { RuntimeEnv } from './env';

export type Client = ReturnType<typeof generateClient<Schema>>;

/** The sync functions talk to AppSync over IAM, which the schema-level
 * `allow.resource(fn)` grants; the Lambda env carries the endpoint. */
export async function dataClient(env: RuntimeEnv): Promise<Client> {
  const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
  Amplify.configure(resourceConfig, libraryOptions);
  return generateClient<Schema>({ authMode: 'iam' });
}

export const fail = (errors?: readonly { message: string }[]) => {
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
};

export async function allPages<T>(
  first: () => Promise<{
    data: T[];
    nextToken?: string | null;
    errors?: readonly { message: string }[];
  }>,
  next: (
    token: string,
  ) => Promise<{ data: T[]; nextToken?: string | null; errors?: readonly { message: string }[] }>,
) {
  const out: T[] = [];
  let page = await first();
  fail(page.errors);
  out.push(...page.data);
  while (page.nextToken) {
    page = await next(page.nextToken);
    fail(page.errors);
    out.push(...page.data);
  }
  return out;
}
