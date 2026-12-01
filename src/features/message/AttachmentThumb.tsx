import { IonIcon } from '@ionic/react';
import { useState } from 'react';
import { useAttachmentLink } from './attachmentApi';
import { iconFor, type Attachment } from './attachmentList';

/** A picture shows itself; everything else shows its kind. The link is the
 * same signed one a tap opens, so the thumbnail costs nothing extra once it
 * is cached, and a file whose bytes will not load falls back to the glyph. */
export function AttachmentThumb({
  messageId,
  file,
  preview,
}: {
  messageId: string;
  file: Attachment;
  /** An image, early enough in the list to be worth fetching. */
  preview: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const link = useAttachmentLink(messageId, file, preview && !broken);
  if (preview && !broken && link.data)
    return (
      <img
        className="mail__file-thumb"
        src={link.data}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        /* A 1×1 tracking pixel is a real attachment and a real image; shown
           as a 28px square it is a flat tile that reads as broken. Anything
           smaller than a glyph shows its kind instead. */
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth < 8 || img.naturalHeight < 8) setBroken(true);
        }}
        data-testid="attachment-thumb"
      />
    );
  return <IonIcon icon={iconFor(file.mime)} aria-hidden="true" className="mail__file-icon" />;
}
