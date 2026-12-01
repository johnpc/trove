import { useIonRouter, useIonViewDidEnter } from '@ionic/react';
import { useCallback, useEffect } from 'react';
import { takeBeneath } from '../../state/resume';

/** If the launch planned a list on top of Mailboxes (state/resume.ts), push it
 * now that Mailboxes is on screen: no animation, so the person lands on their
 * list, and a real push, so Mailboxes is beneath it for the edge swipe. Taken
 * once; a second call finds nothing. The timer covers a Mailboxes that mounted
 * after Ionic had already reported its arrival (it waits for sign-in). */
export function useOpenBeneath(): void {
  const router = useIonRouter();
  const open = useCallback(() => {
    const target = takeBeneath();
    if (target) router.push(target, 'none', 'push');
  }, [router]);
  useIonViewDidEnter(open);
  useEffect(() => {
    const t = setTimeout(open, 150);
    return () => clearTimeout(t);
  }, [open]);
}
