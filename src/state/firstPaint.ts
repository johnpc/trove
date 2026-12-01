/** How much of a long list a screen paints on its way in. Ionic slides a new
 * page in only after it has rendered, so the first open of a real inbox (233
 * rows) waited for every row before the slide could start. Measured on the
 * mini in WebKit against real mail, three cold opens each: the inbox was on
 * screen 197–226 ms after the tap with every row painted up front, 97–127 ms
 * with a screenful first; the slide finished ~100 ms sooner too.
 *
 * So a list paints its first screenful (`entering`) and the rest once the page
 * has arrived (`arrived`). The cut is far below any screen's height of rows
 * and far above any test's list. Nothing is lost by it: counts, the sweep,
 * select-all and the keyboard all work on the data, not on the painted rows. */
export const FIRST_PAINT_ROWS = 40;

export type PaintPhase = 'entering' | 'arrived';

export const rowsToPaint = (total: number, phase: PaintPhase): number =>
  phase === 'arrived' ? total : Math.min(total, FIRST_PAINT_ROWS);
