import { useCallback, useState } from 'react';
import { remove, uploadData } from 'aws-amplify/storage';
import { showToast } from '../shell/toastBus';
import { decodeFiles, encodeFiles, fileKey, type OutgoingFile } from './outgoingFiles';

/** Attaching files to a draft: each one goes to the writer's own folder in the
 * storage bucket as it is picked, and the draft names it. Removing one takes
 * the object with it, so nothing uploaded is left behind. */
export function useAttachFiles(draftId: string, value: string, onChange: (text: string) => void) {
  const files = decodeFiles(value);
  const [busy, setBusy] = useState(0);

  const add = useCallback(
    async (picked: readonly File[]) => {
      setBusy((n) => n + picked.length);
      const added: OutgoingFile[] = [];
      for (const file of picked) {
        const path = fileKey(draftId, file.name);
        try {
          await uploadData({ path, data: file, options: { contentType: file.type } }).result;
          added.push({
            key: path,
            name: file.name,
            mime: file.type || 'application/octet-stream',
            size: file.size,
          });
        } catch (e) {
          showToast(`Couldn't attach ${file.name}: ${e instanceof Error ? e.message : 'unknown'}`);
        } finally {
          setBusy((n) => n - 1);
        }
      }
      if (added.length) onChange(encodeFiles([...files, ...added]));
    },
    [draftId, files, onChange],
  );

  const drop = useCallback(
    async (key: string) => {
      onChange(encodeFiles(files.filter((f) => f.key !== key)));
      await remove({ path: key }).catch(() => undefined);
    },
    [files, onChange],
  );

  return { files, busy, add, drop };
}
