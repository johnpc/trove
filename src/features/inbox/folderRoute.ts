import { useParams } from 'react-router-dom';

/** The folder a `/folder/:mailboxId/:folderId` page shows; empty elsewhere. */
export function useFolderRoute() {
  // react-router hands params back decoded already.
  const { mailboxId = '', folderId = '' } = useParams<{ mailboxId: string; folderId: string }>();
  return { mailboxId, folderId };
}
