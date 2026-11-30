<p align="center">
  <img src="assets/banner.png" alt="Trove — email that clears itself" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/johnpc/trove/actions/workflows/ci.yml"><img src="https://github.com/johnpc/trove/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/license-MIT-9066b5" alt="MIT" />
</p>

# Trove

**Email that clears itself.** Trove assumes every message you've read is done. One swipe archives all
of it; you only ever act on what you want to _keep_. Mail from anyone you've written to stays by
default. Every inbox in one place, one sign-in on every device, built iOS-first and great on the web.

Live at **[trove.jpc.io](https://trove.jpc.io)**.

## Multiswipe

| Gesture                                  | What happens                                                           |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| Read a message (or let it sit on screen) | It's marked **seen** and quietly dims.                                 |
| Swipe a row right · tap its bookmark     | **Keep** it. Kept mail is never swept and lives on the Trove tab.      |
| Swipe a row left                         | Archive just that one.                                                 |
| **Drag the handle at the bottom**        | Archive **everything seen and not kept**, at once. 10 seconds of Undo. |

Mail from people you've emailed arrives already kept — the badge says so, one tap un-keeps it.

## Features

| Feature                                           | Status |
| ------------------------------------------------- | ------ |
| Unified inbox across mailboxes                    | ✅     |
| Multiswipe sweep handle with live count + Undo    | ✅     |
| Keep / archive per row (swipe, tap, detail)       | ✅     |
| Default-keep for people you've written to         | ✅     |
| Trove tab (everything you kept)                   | ✅     |
| Light / dark / system appearance                  | ✅     |
| Email + password sign-in, sign-up, password reset | ✅     |
| Long-lived sessions (sign in once per device)     | ✅     |
| PWA + iOS + Android shells                        | ✅     |
| Gmail / Outlook / iCloud / IMAP sync              | ⬜     |
| Sign in with Apple / Google                       | ✅     |
| Compose, reply, search, snooze                    | ⬜     |

## How it works

- **Client:** Ionic 9 + React 19 + TypeScript (strict), Vite, Capacitor. react-query for all server
  state; every write is an optimistic cache update with rollback, so taps are instant.
- **Backend:** AWS Amplify Gen2 — Cognito (auth), AppSync + DynamoDB (data). Every model is owner-scoped;
  there is no guest read path. Sessions use a 10-year refresh token so you sign in once per device.
- **Seen** means a row sat ≥60% on screen for 1.2 s, or you opened it. **Kept** is explicit. The sweep
  archives `seen && !kept`. Known senders are marked kept when mail is ingested.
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

Two paths into the same Cognito user pool, chosen at runtime by `Capacitor.isNativePlatform()`:

- **Web**: Cognito's hosted OAuth endpoint fronts both providers (`amplify/auth/resource.ts` →
  `loginWith.externalProviders`); the browser leaves and comes back to a callback URL.
- **iOS / Android shells**: the OS sign-in sheet (`@capgo/capacitor-social-login`: Apple's
  `ASAuthorizationController`, Google's native sheet) returns an identity token. The app opens the
  account with Cognito **CUSTOM_AUTH** (`src/features/auth/tokenSignIn.ts`): the challenge answer is
  `{provider, token}`, and the `verify-auth-challenge` Lambda (`amplify/auth/social-token/verify.ts`)
  checks signature, issuer, audience and that the token's email is the account's email. First-time
  users are registered with the token in `clientMetadata`; `pre-sign-up` confirms them without an
  email code. A valid token for one email can never open another account.

The buttons render only when the deployed outputs list the provider (`auth.oauth.identity_providers`),
so the fake backend and a sandbox without secrets show email/password only — never a button that
cannot work. iOS needs the `com.apple.developer.applesignin` entitlement and the reversed Google iOS
client id as a URL scheme (both in `ios/App/App/`).

Secrets (sandbox: `npx ampx sandbox secret set NAME`; hosting: SSM `/amplify/shared/<appId>/NAME`):
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SIWA_CLIENT_ID` (the Services ID
`com.johncorser.trove.signin`), `SIWA_TEAM_ID`, `SIWA_KEY_ID`, `SIWA_PRIVATE_KEY` (the `.p8`).

Provider consoles list each stack's hosted-UI domain (`auth.oauth.domain` in the outputs) as
`https://<domain>/oauth2/idpresponse` — production is `8e711feaadd8e449ac9d.auth.us-west-2.amazoncognito.com`
(Google: project "Trove" → Auth Platform → Clients → "Trove web (Cognito)"; Apple: Services ID
`com.johncorser.trove.signin` → Sign in with Apple → Configure). A new sandbox gets its own domain;
add its URL to both consoles before testing social sign-in against it. Never pin `domainPrefix`:
changing the domain breaks every registered URL. Native (Capacitor) callback
`com.johncorser.trove://auth/` is registered but the in-app browser flow is a later slice.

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
