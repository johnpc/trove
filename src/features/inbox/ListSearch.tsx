import { IonSearchbar } from '@ionic/react';
import { useEffect, useRef } from 'react';
import { cancelMode, searchPlaceholder } from './searchField';
import type { InboxMode } from './useInbox';

/** The list's search field. On a phone it is modal to the list — it takes the
 * rows' room, so Mail pairs it with Cancel, and so do we: the x only clears
 * the words. Beside a sidebar the field is always there and has no Cancel. */
export function ListSearch({
  mode,
  rail,
  value,
  onSearch,
  onClose,
}: {
  mode: InboxMode;
  rail: boolean;
  value: string | null;
  onSearch: (q: string | null) => void;
  onClose: () => void;
}) {
  const bar = useRef<HTMLIonSearchbarElement>(null);
  useEffect(() => {
    if (!rail) void bar.current?.setFocus();
  }, [rail]);
  return (
    <IonSearchbar
      ref={bar}
      className="inbox__search"
      placeholder={searchPlaceholder(mode)}
      value={value ?? ''}
      debounce={150}
      onIonInput={(e) => onSearch(e.detail.value?.trim() || null)}
      showCancelButton={cancelMode(rail)}
      onIonCancel={() => {
        onSearch(null);
        onClose();
      }}
      data-testid="inbox-search"
    />
  );
}
