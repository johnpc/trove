/** A fresh read, then the spinner lets go whether the read succeeded or not (a
 * failure shows up as the list's own error state, not a spinner that never ends). */
export const settleRefresh = (onRefresh: () => Promise<void>, complete: () => void) =>
  onRefresh().then(complete, complete);
