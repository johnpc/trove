import { IonIcon } from '@ionic/react';
import { closeOutline } from 'ionicons/icons';
import { formatBytes, iconFor } from '../message/attachmentList';
import type { OutgoingFile } from './outgoingFiles';

/** The files this draft will send, as chips under the header — the same shape
 * a received message's files take, with a way to take one back off. */
export function DraftFiles({
  files,
  onDrop,
}: {
  files: readonly OutgoingFile[];
  onDrop: (key: string) => void;
}) {
  if (files.length === 0) return null;
  return (
    <ul
      className="mail__files compose__files"
      aria-label="Attached files"
      data-testid="draft-files"
    >
      {files.map((f) => (
        <li key={f.key}>
          <span className="mail__file" data-testid="draft-file">
            <IonIcon icon={iconFor(f.mime)} aria-hidden="true" className="mail__file-icon" />
            <span className="mail__file-name">{f.name}</span>
            <span className="mail__file-size tv-muted">{formatBytes(f.size)}</span>
            <button
              type="button"
              className="compose__file-x"
              aria-label={`Remove ${f.name}`}
              onClick={() => onDrop(f.key)}
            >
              <IonIcon icon={closeOutline} aria-hidden="true" />
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
