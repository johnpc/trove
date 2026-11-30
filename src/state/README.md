# Explicit state machines

Every piece of UI state that used to live as a handful of booleans and refs is a pure
`transition(state, event) → state` function here, with a discriminated-union state type.
Hooks dispatch events; components render by `status`. Nothing in a component decides.

| Machine     | States                                              | Drives                                    |
| ----------- | --------------------------------------------------- | ----------------------------------------- |
| `auth`      | loading → authenticated \| unauthenticated          | `AuthProvider`, `RequireAuth`, `Welcome`  |
| `asyncForm` | idle → submitting → idle \| failed                  | sign-in / sign-up / reset forms           |
| `message`   | fresh → read → kept / archived (+ restore)          | triage writes, row styling, the sweep     |
| `sweep`     | idle → dragging → (fire \| spring) → idle           | the multiswipe handle                     |
| `dwell`     | unseen → dwelling → seen (or back)                  | when a row counts as "seen"               |
| `compose`   | loading → writing ⇄ sending → sent (\| unavailable) | the compose screen and its pane           |
| `toast`     | hidden ↔ visible (timed)                            | the Undo / error toast                    |
| `load`      | loading \| error \| empty \| ready                  | every data screen via `LoadState`         |
| `theme`     | light \| dark \| system (+ OS scheme)               | `ThemeProvider` (lives in features/theme) |

Rules: transitions are total (every event in every state returns a state), impossible
combinations cannot be expressed, and each machine has an exhaustive unit test.

- `seen.ts` — the per-session seen set (MARK / UNSEE / RESET). Client-only; the store in
  `features/inbox/seenSession.ts` holds it in memory for the life of the app process.
