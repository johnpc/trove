# Explicit state machines

Every piece of UI state that used to live as a handful of booleans and refs is a pure
`transition(state, event) → state` function here, with a discriminated-union state type.
Hooks dispatch events; components render by `status`. Nothing in a component decides.

| Machine                                                               | States                                              | Drives                                                                     |
| --------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------- |
| `auth`                                                                | loading → authenticated \| unauthenticated          | `AuthProvider`, `RequireAuth`, `Welcome`                                   |
| `asyncForm`                                                           | idle → submitting → idle \| failed                  | sign-in / sign-up / reset forms                                            |
| `message`                                                             | fresh → read → kept / archived (+ restore)          | triage writes, row styling, the sweep                                      |
| `sweep`                                                               | idle → dragging → (fire \| spring) → idle           | the multiswipe handle                                                      |
| `dwell`                                                               | unseen → dwelling → seen (or back)                  | when a row counts as "seen"                                                |
| `compose`                                                             | loading → writing ⇄ sending → sent (\| unavailable) | the compose screen and its pane                                            |
| `toast`                                                               | hidden ↔ visible (timed)                            | the Undo / error toast                                                     |
| `load`                                                                | loading \| error \| empty \| ready                  | every data screen via `LoadState`                                          |
| `theme`                                                               | light \| dark \| system (+ OS scheme)               | `ThemeProvider` (lives in features/theme)                                  |
| `sweep`                                                               | …dragging carries the `count` it was grabbed with   | `useSweepDrag` holds seen marks while dragging, released by effect cleanup |
| `undo`                                                                | none → open(rows, at, settled) → none               | `useTriageActions` via `inbox/undoStore.ts`: one batch per Undo window     |
| `deleteAccount`                                                       | idle → confirming → deleting → idle \| failed       | You → Delete account: the server purge, then Cognito's own DeleteUser      |
| `pane`                                                                | (pure) stay \| wait \| yield \| park                | a draft in the wide pane when a row is tapped beside it                    |
| `quote`                                                               | none \| waiting → found (sticky) \| missing         | `useQuoted`: the message a reply quotes                                    |
| `inflight`                                                            | a set of keys in flight                             | `Attachments`: every file opening, not only the last                       |
| `resume`                                                              | (pure) `bootPath` → the URL a launch opens at       | `main.tsx`, before the router mounts                                       |
| `firstPaint`                                                          | entering (a screenful) → arrived (every row)        | `useFirstPaint` in `InboxList`: the first open slides in ~100 ms sooner    |
| `select`, `nuke`, `collapsed`, `seen`, `dwell`, `route`, `lastScreen` | see each file                                       | lists, clean-up, folds, the seen set                                       |

Rules: transitions are total (every event in every state returns a state), impossible
combinations cannot be expressed, and each machine has an exhaustive unit test.

- `seen.ts` — the per-session seen set (MARK / UNSEE / RESET). Client-only; the store in
  `features/inbox/seenSession.ts` holds it in memory for the life of the app process.

## Rules learned the hard way

- **Boot needs no navigation.** A launch's destination is decided before the router exists
  (`resume.bootPath`, applied in `main.tsx`). A navigation fired when the session woke was
  dropped by Ionic in the native shell: the URL said `/inbox`, Mailboxes stayed on screen,
  and tapping All Inboxes (a link to the current URL) did nothing.
- **A decision about a lifecycle reads the lifecycle**, never a boolean derived beside it.
  `dirty` is false while a draft is still loading, so "row tapped and not dirty → leave"
  deleted saved drafts; `pane.paneStep` asks the `compose` state instead.
- **Found is sticky.** Anything resolved from a live cache that can later drop it (a quoted
  row archived beside the draft) keeps what it found for its id (`quote`).
- **A hold is released by cleanup, not by the happy path.** The sweep's seen hold follows
  `dragging` in an effect, so an unmount mid-drag cannot leave the seen set frozen.
- **Late results write against the present.** An upload that lands after a second pick
  reads the draft's files when it lands (`useAttachFiles`), and writes nothing into a draft
  that is gone.

## Looked at and left, on purpose

Two-phase sign-up / reset (`phase` beside `asyncForm`: forward-only, nothing to go wrong),
the toast's focus pause (one consumer), the message view's "mark once per id" ref (an
idempotent memo, not a lifecycle), Remove mailbox / Cancel draft / Unsubscribe (an alert
boolean beside one mutation; nothing left to race once the pane asks `paneStep`), and the
native social plugin's init singleton.
