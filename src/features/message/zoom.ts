/** The arithmetic of reading a mail at the size you want. The pane has a `fit`
 * scale (≤ 1: the sender's 600px laid-out width shrunk to the paper) and a
 * `zoom` multiplier on top (≥ 1). Mail's gestures: pinch to zoom, double-tap
 * to toggle between fit and natural size. */
export const MAX_SCALE = 3;

export const distance = (
  a: { clientX: number; clientY: number },
  b: { clientX: number; clientY: number },
) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/** The zoom a pinch has reached, from where it began; never below fit, never
 * past MAX_SCALE on screen. */
export function pinchZoom(startZoom: number, startDist: number, dist: number, fit: number): number {
  if (startDist <= 0) return startZoom;
  const max = MAX_SCALE / fit;
  return Math.min(max, Math.max(1, startZoom * (dist / startDist)));
}

/** Double-tap: zoomed → back to fit; at fit → natural size (or 2× when it
 * already fit). */
export function toggleZoom(zoom: number, fit: number): number {
  if (zoom > 1) return 1;
  return fit < 1 ? 1 / fit : 2;
}
