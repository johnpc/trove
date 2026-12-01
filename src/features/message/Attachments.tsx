import type { InboxMessage } from '../inbox/triage';
import { useOpenAttachment } from './attachmentApi';
import { AttachmentThumb } from './AttachmentThumb';
import { attachmentsOf, formatBytes, previewable, type Attachment } from './attachmentList';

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
      {files.map((f, i) => (
        <li key={f.part}>
          <button
            type="button"
            className="mail__file"
            onClick={() => open.mutate(f)}
            disabled={busy === f.part}
            data-testid="message-attachment"
          >
            <AttachmentThumb messageId={id} file={f} preview={previewable(f, i)} />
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
