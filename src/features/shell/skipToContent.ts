/** Move focus from the sidebar to the visible page's content, so a keyboard
 * user does not tab through every navigation item on every screen. Ionic keeps
 * previous pages mounted, so only the page that is not hidden counts. */
export function skipToContent(): void {
  if (typeof document === 'undefined') return;
  const page =
    document.querySelector<HTMLElement>('.ion-page:not(.ion-page-hidden)') ??
    document.querySelector<HTMLElement>('.ion-page');
  const target = page?.querySelector<HTMLElement>('ion-content') ?? page;
  if (!target) return;
  // Containers are not focusable by default; -1 takes focus without a tab stop.
  target.setAttribute('tabindex', '-1');
  target.focus();
}
