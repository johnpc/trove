import { IonIcon } from '@ionic/react';
import { attachOutline } from 'ionicons/icons';
import { useRef } from 'react';

/** Mail's paperclip: pick files to send along. A real file input behind the
 * glyph, so the platform's own picker (and the camera roll on a phone) opens. */
export function AttachButton({
  busy,
  onPick,
}: {
  busy: number;
  onPick: (files: readonly File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className="compose__attach tv-hit"
        onClick={() => input.current?.click()}
        aria-label="Attach files"
        data-testid="compose-attach"
      >
        <IonIcon icon={attachOutline} aria-hidden="true" />
        {busy > 0 && <span className="compose__attach-busy">{busy}</span>}
      </button>
      <input
        ref={input}
        type="file"
        multiple
        className="tv-sr-only"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="compose-file-input"
        onChange={(e) => {
          onPick([...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
    </>
  );
}
