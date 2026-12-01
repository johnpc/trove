/** The arithmetic of reading a mail at the size you want. The pane has a `fit`
 * scale (≤ 1: the sender's 600px laid-out width shrunk to the paper) and a
 * `zoom` multiplier on top (≥ 1). Mail's gestures: pinch to zoom, double-tap
 * to toggle between fit and natural size. */
export const MAX_SCALE = 3;
/** How small a body may be shrunk to fit. A sender's 600px layout on a 361px
 * phone is 0.6; a stray 2000px image would be 0.18, which is a grey smudge —
 * past this floor the body stays readable and the extra width pans instead. */
export const MIN_FIT = 0.45;

/** The scale that fits a laid-out width into the room there is: 1 when it
 * already fits, never below MIN_FIT, and nothing at all until both are known
 * (an image that has not loaded reports no width, and measuring then once was
 * how a wide mail came to overflow silently). */
export function fitScale(natural: number, room: number): number {
  if (!(natural > 0) || !(room > 0)) return 1;
  if (natural <= room + 1) return 1;
  return Math.max(MIN_FIT, room / natural);
}

/** Whether the body is still wider than its room at this scale — a fit held at
 * MIN_FIT does not fit, and the rest of it has to be pannable. */
export const overflows = (natural: number, room: number, scale: number) =>
  natural > 0 && room > 0 && natural * scale > room + 1;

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
