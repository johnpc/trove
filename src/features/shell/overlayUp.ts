/** Whether an Ionic overlay (sheet, alert, popover, modal) is PRESENTED right
 * now. A controlled overlay stays in the DOM while closed — Ionic marks it
 * `overlay-hidden` and React leaves its `isOpen` false; only a shown one owns
 * the keyboard. */
export const overlayUp = (): boolean =>
  [...document.querySelectorAll('ion-action-sheet, ion-alert, ion-popover, ion-modal')].some(
    (el) =>
      !el.classList.contains('overlay-hidden') &&
      (el as HTMLElement & { isOpen?: boolean }).isOpen !== false,
  );
