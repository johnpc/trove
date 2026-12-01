import { useCallback, useEffect, useRef, useState } from 'react';
import { remove, uploadData } from 'aws-amplify/storage';
import { showToast } from '../shell/toastBus';
import { decodeFiles, encodeFiles, fileKey, type OutgoingFile } from './outgoingFiles';

/** Attaching files to a draft: each one goes to the writer's own folder in the
 * storage bucket as it is picked, and the draft names it. Removing one takes
 * the object with it, so nothing uploaded is left behind.
 *
 * An upload finishes LATER than the render that started it, so it reads the
 * draft's files as they are when it lands, not as they were when it began: two
 * quick picks each added to the same stale list, and the second wiped the
 * first. And a draft that is gone by then (deleted, sent, the pane closed)
 * gets nothing written into it — that re-saved a deleted draft into Drafts —
 * and its freshly uploaded objects are removed instead of orphaned. */
/** Upload one picked file; what the draft will name, or null (and a toast) if it failed. */
async function uploadOne(draftId: string, file: File): Promise<OutgoingFile | null> {
  const path = fileKey(draftId, file.name);
  try {
    await uploadData({ path, data: file, options: { contentType: file.type } }).result;
    return {
      key: path,
      name: file.name,
      mime: file.type || 'application/octet-stream',
      size: file.size,
    };
  } catch (e) {
    showToast(`Couldn't attach ${file.name}: ${e instanceof Error ? e.message : 'unknown'}`);
    return null;
  }
}

/** False once the component is gone: a late result must not write into it. */
function useStillHere() {
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  return here;
}

/** Write the draft's files back against what it holds NOW, not what it held
 * when the caller's render ran. */
function useWriteFiles(value: string, onChange: (text: string) => void) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  return useCallback(
    (next: (now: OutgoingFile[]) => OutgoingFile[]) => {
      const text = encodeFiles(next(decodeFiles(latest.current)));
      latest.current = text;
      onChange(text);
    },
    [onChange],
  );
}

/** Take back what was uploaded for a draft that is gone. */
const discard = (added: readonly OutgoingFile[]) =>
  Promise.all(added.map((f) => remove({ path: f.key }).catch(() => undefined)));

export function useAttachFiles(draftId: string, value: string, onChange: (text: string) => void) {
  const files = decodeFiles(value);
  const [busy, setBusy] = useState(0);
  const live = useStillHere();
  const write = useWriteFiles(value, onChange);

  const add = useCallback(
    async (picked: readonly File[]) => {
      setBusy((n) => n + picked.length);
      const added: OutgoingFile[] = [];
      for (const file of picked) {
        const one = await uploadOne(draftId, file);
        if (one) added.push(one);
        if (live.current) setBusy((n) => n - 1);
      }
      if (!added.length) return;
      if (live.current) write((now) => [...now, ...added]);
      else await discard(added);
    },
    [draftId, write, live],
  );

  const drop = useCallback(
    async (key: string) => {
      write((now) => now.filter((f) => f.key !== key));
      await remove({ path: key }).catch(() => undefined);
    },
    [write],
  );

  return { files, busy, add, drop };
}
