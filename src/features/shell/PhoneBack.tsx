import { IonBackButton, IonButtons } from '@ionic/react';
import { useRailLayout } from './useWideLayout';

/** A back button that exists only where there is no sidebar to navigate with. */
export function PhoneBack({ href, text }: { href: string; text: string }) {
  if (useRailLayout()) return null;
  return (
    <IonButtons slot="start">
      <IonBackButton defaultHref={href} text={text} />
    </IonButtons>
  );
}
