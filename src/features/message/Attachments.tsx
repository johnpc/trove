import { IonIcon } from '@ionic/react';
import type { InboxMessage } from '../inbox/triage';
import { useOpenAttachment } from './attachmentApi';
import { attachmentsOf, formatBytes, iconFor, type Attachment } from './attachmentList';

/** Mail's row of files under the header: a glyph, the name, the size. A tap
 * opens the file in its own tab. Mounts nothing on a message without any. */
export function Attachments({ m }: { m: InboxMessage }) {
  const files = attachmentsOf(m);
  return files.length ? <FileRow id={m.id} files={files} /> : null;
}

function FileRow({ id, files }: { id: string; files: Attachment[] }) {
  const open = useOpenAttachment(id);
  const busy = open.isPending ? open.variables?.part : null;
  return (
    <ul className="mail__files" data-testid="message-attachments" aria-label="Attachments">
      {files.map((f) => (
        <li key={f.part}>
          <button
            type="button"
            className="mail__file"
            onClick={() => open.mutate(f)}
            disabled={busy === f.part}
            data-testid="message-attachment"
          >
            <IonIcon icon={iconFor(f.mime)} aria-hidden="true" className="mail__file-icon" />
            <span className="mail__file-name">{f.name}</span>
            <span className="mail__file-size tv-muted">
              {busy === f.part ? 'Opening…' : formatBytes(f.size)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
