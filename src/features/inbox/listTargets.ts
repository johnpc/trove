/** Where the list's rows lead, and which one reads as open, for the three
 * cases the list has: a phone (each row its own page), a wide screen reading
 * (the pane, `?m=`), and a wide screen writing (the draft keeps the pane, so a
 * row only records the wish and the quoted row stays marked). */
export interface RowTargets {
  hrefFor: (id: string) => string;
  selected: string | null;
}

const onItsOwnPage = (id: string) => `/mail/${id}`;

export function listTargets(
  wide: boolean,
  composing: RowTargets & { open: boolean },
  pane: RowTargets,
): RowTargets {
  if (!wide) return { hrefFor: onItsOwnPage, selected: null };
  return composing.open ? { hrefFor: composing.hrefFor, selected: composing.selected } : pane;
}
