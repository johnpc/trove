<p align="center">
  <img src="assets/banner.png" alt="Trove — email that clears itself" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/johnpc/trove/actions/workflows/ci.yml"><img src="https://github.com/johnpc/trove/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/license-MIT-9066b5" alt="MIT" />
</p>

# Trove

**Email that clears itself.** Trove assumes every message you've seen is done. One swipe archives all
of it; you only ever act on what you want to _keep_. Mail from anyone you've written to stays by
default. Every inbox in one place, one sign-in on every device, built iOS-first and great on the web.

Live at **[trove.jpc.io](https://trove.jpc.io)**.

## Multiswipe

| Gesture                                  | What happens                                                                        |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| Let a message sit on screen (or open it) | It's marked **seen** — this session only — and condenses, gray, with a Keep button. |
| Swipe a row right · tap its bookmark     | **Keep** it. Kept mail is never swept; it stays in the inbox with a purple badge.   |
| Swipe a row left                         | Archive just that one.                                                              |
| **Drag the handle at the bottom**        | Archive **everything seen and not kept**, at once. 10 seconds of Undo.              |

Mail from people you've emailed arrives already kept — the badge says so, one tap un-keeps it.

## Features

| Feature                                                                       | Status |
| ----------------------------------------------------------------------------- | ------ |
| Unified inbox across mailboxes                                                | ✅     |
| Multiswipe sweep handle with live count + Undo                                | ✅     |
| Keep / archive per row (swipe, tap, detail)                                   | ✅     |
| Default-keep for people you've written to                                     | ✅     |
| Mailbox clean-up (archive everything older than…)                             | ✅     |
| Desktop layout: sidebar, list, reading pane                                   | ✅     |
| Compose, reply, reply all, Cc, forward                                        | ✅     |
| Search: Trove's rows at once, then the mail server (bodies, Archive, folders) | ✅     |
| MCP server: Trove as a tool for agents (`mcp/`, `npm run mcp`)                | ✅     |
| HTML mail, sanitized, images as sent                                          | ✅     |
| Folders: move messages, browse what is filed                                  | ✅     |
| Mark unread; read state synced both ways                                      | ✅     |
| Unread counts per mailbox in the sidebar                                      | ✅     |
| Light / dark / system appearance                                              | ✅     |
| Email + password sign-in, sign-up, password reset                             | ✅     |
| Long-lived sessions (sign in once per device)                                 | ✅     |
| PWA + iOS + Android shells                                                    | ✅     |
| Gmail + IMAP (iCloud, Fastmail…) sync, 2-min poll                             | ✅     |
| Outlook / Graph sync                                                          | ⬜     |
| Sign in with Apple / Google                                                   | ✅     |
| Snooze                                                                        | ⬜     |

## How it works

- **Client:** Ionic 9 + React 19 + TypeScript (strict), Vite, Capacitor. react-query for all server
  state; every write is an optimistic cache update with rollback, so taps are instant.
- **Backend:** AWS Amplify Gen2 — Cognito (auth), AppSync + DynamoDB (data). Every model is owner-scoped;
  there is no guest read path. Sessions use a 10-year refresh token so you sign in once per device.
- **Seen** means a row was ≥60% on screen, or you opened it. **Kept** is explicit. The sweep
  archives `seen && !kept`. **Seen** is client-side and per session (`src/state/seen.ts`): an
  in-memory set, no network, empty again when the app is killed. **Read** is the provider's state,
  kept by sync and set when a message is opened. Known senders are marked kept when mail is ingested.
- **Today the mailbox is a seeded demo.** Provider sync lands as Lambdas that write straight to
  DynamoDB; the app you see does not change.

## Where the data comes from

The demo inbox is seeded from `amplify/seed/fixtures/` — two mailboxes, three known senders, fourteen
messages — into the signed-in user's own rows. Acceptance tests read that real data from the live
backend.

## Install

- **Web / PWA:** open [trove.jpc.io](https://trove.jpc.io) and "Add to Home Screen".
- **iOS:** TestFlight link coming with the first build.
- **Android:** a debug APK is attached to each GitHub Release.

## Testing philosophy

- Every data flow has a Gherkin scenario that asserts on real rendered data, and every state machine
  in `src/state/` has an exhaustive unit test.
- **CI runs the whole app against a fake backend** (`npm run test:e2e:fake`): a loopback Cognito +
  AppSync stand-in seeded from the same fixtures as production's seed. No AWS credentials, no shared
  server, no network weather.
- **There is no such thing as a flaky test.** A test that fails sometimes is a bug in the test or
  the app; it gets fixed, never retried into green or skipped.

## Sign in with Apple / Google

One mechanism everywhere, so a person is the same Cognito user on every platform: the provider's
own UI hands the app an identity token, and Cognito **CUSTOM_AUTH** (`src/features/auth/tokenSignIn.ts`)
turns it into a session. The order is register-first (Cognito hides user-existence errors): a sign-up
that fails with "exists" is the returning-user path; a new user is created with the token in
`clientMetadata` so `pre-sign-up` confirms them without an email code. The challenge answer is
`{provider, token}`; `verify-auth-challenge` (`amplify/auth/social-token/verify.ts`) checks signature,
issuer, audience and that the token's email is the account's email, and logs every rejection reason.

Provider UIs: iOS/Android shells use the OS sheets (`@capgo/capacitor-social-login`); the web uses
Apple's popup SDK and Google's redirect to our own `/auth/callback` (`src/features/auth/webSocial.ts`,
`AuthCallback.tsx`). No Cognito hosted UI. Buttons render against every real backend and are hidden
on the fake one (no auth triggers there).

Registered with the providers: Apple Services ID `com.johncorser.trove.signin` (domain `trove.jpc.io`,
return URL `https://trove.jpc.io/auth/callback`; Apple requires https, so the popup does not work on
localhost) and key `N8T9563Z54`; Google web client `…kqtp…` (redirects `https://trove.jpc.io/auth/callback`,
`http://localhost:5173/auth/callback`) and iOS client `…j7ng…` (bundle id). Token audiences the Lambdas
accept live in `amplify/auth/social-token/resource.ts` as plain env values: never `secret()` there,
because `process.env` only ever sees Amplify's placeholder string for a secret.

## Mailbox sync

Connected mailboxes live in `amplify/functions/`: `gmail-connect` and `imap-connect` back the
`connectGmail` / `connectImap` mutations (verify credentials, create the Mailbox + its
`MailboxSecret`, run the first pull); `mail-sync` runs **every 2 minutes** and, per mailbox, pulls new
inbox mail since the cursor, learns known senders from the Sent folder (mail from them is kept at
ingest), and pushes the user's decisions back: archived here → out of the provider's inbox, restored
(undo) → back in. `remoteArchived` records what was pushed, so every step is idempotent.

- **Gmail**: authorization-code flow with `gmail.modify`, offline access; the refresh token is the
  secret. Cursor = `historyId`; a stale cursor falls back to the recent inbox and dedupes by message id.
  Archive = remove the `INBOX` label. Google treats the scope as restricted: until the app passes
  Google's verification the consent screen warns and only ~100 users can grant it.
- **IMAP**: `imapflow` + `mailparser`; app-specific password. Messages are keyed by `Message-ID`
  (stable across moves); cursor = highest INBOX UID; archive = move to the first existing `Archive`
  folder; restore = search by Message-ID there and move back.
- **Folders**: each sync lists the mailbox's folders (Gmail: your own labels; IMAP: your own
  folders), moves what you filed in Trove to the matching folder or label, and pulls each folder on
  its own cursor — so mail a provider rule files straight into a folder appears in Trove too, already
  filed. A folder deleted or renamed at the provider sends what Trove had filed there back to the inbox.
- `MailboxSecret` has a member-less group rule, so no signed-in client can read it; the functions get
  schema-level IAM access (`allow.resource`). Providers are modelled as a `MailProvider` port and the
  store as a `Store` port (`amplify/functions/mail/types.ts`), so the sync logic is unit-tested with fakes.

## Develop

```bash
npm install
AWS_PROFILE=personal npx ampx sandbox --once   # your own backend
npm run e2e-config && npm run ensure-editor && npm run seed
npm run dev                                     # http://localhost:5173
npm run quality                                 # the full gate CI runs
npm run test:e2e:fake                           # Gherkin acceptance against the fake backend (no AWS)
npm run test:e2e                                # the same scenarios against your sandbox
```

See `AGENTS.md` for the working agreement, conventions, state machines, and quality gates.
