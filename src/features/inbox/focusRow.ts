/** Move focus to a row and bring it into view. Arrow keys that only moved a
 * highlight left a scre-reader user hearing nothing and a sighted keyboard
 * user scrolled away from their own selection. */
export function focusRow(id: string | null): void {
  if (!id || typeof document === 'undefined') return;
  const go = () => {
    const row = document.querySelector<HTMLElement>(`[data-message-id="${id}"]`);
    if (!row) return;
    const target = row.querySelector<HTMLElement>('a, button, ion-item') ?? row;
    target.focus?.();
    row.scrollIntoView?.({ block: 'nearest' });
  };
  // After the render that marks the row selected.
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go);
  else go();
}
