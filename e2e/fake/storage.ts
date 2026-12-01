/**
 * Stands in for `aws-amplify/storage` when the app runs against the fake
 * backend (the Vite alias swaps it in, as it does the outputs): a real upload
 * needs AWS credentials the fake has none of. Bytes are kept in memory, so an
 * attached file behaves exactly as it does in production — it appears on the
 * draft, it can be taken back off — with zero AWS.
 */
const objects = new Map<string, Blob>();

export function uploadData({ path, data }: { path: string; data: Blob; options?: object }) {
  return {
    result: (async () => {
      objects.set(path, data);
      return { path };
    })(),
  };
}

export async function remove({ path }: { path: string }) {
  objects.delete(path);
  return { path };
}

/** What the fake holds, for a test that wants to look. */
export const uploaded = () => [...objects.keys()];
