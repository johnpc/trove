# Trove

**Trove is email that clears itself.** It assumes every message you've seen is done. One swipe on the
handle at the bottom archives everything you've seen and didn't explicitly keep; mail from anyone
you've ever written to is kept by default. Multiple mailboxes, one sign-in on every device, iOS first
but great on every screen and the web.

Architecture, quality bar, and toolchain descend from **spork** (`~/repo/spork`); when a pattern is
unclear here, that is the reference implementation. The visual language takes heavy inspiration from
the 2016 Notion.ai mail app: purple, a smiling-envelope mark that doubles as the Mail tab, and a round
count badge on the sweep handle. Tabs: **Mail** and **You** (mailboxes, appearance, account).

## How we work together (read this first)

The person directing you may be **non-technical** — they own the **product** (WHAT). You own the
**HOW**: architecture, code quality, testing, every technical decision below.

- **Never ask them to make a technical call.** Don't surface coverage, CRAP, lint, file-length, library
  choices, or schema design as questions. Decide to the standards in this file, silently.
- **Translate vague ideas into Gherkin.** Propose concrete `.feature` scenarios and confirm those.
- **Only escalate genuine product questions** — ambiguous behavior, scope, copy, what a screen does.

## Workflow: specs-first vertical slices

Every feature ships as one **thin vertical slice** — UI + hook + API + backend model + tests.

1. **Spec first.** Gherkin in `e2e/features/<slice>/*.feature`, steps in `e2e/steps/`.
2. **Scaffold backend only as the slice needs it** (`amplify/data/resource.ts` + seed fixtures).
3. **Implement** following the conventions below.
4. **`npm run quality` green locally** (husky runs it on every commit).
5. **Deploy + seed** if the backend changed (`npx ampx sandbox --once`, `npm run seed`).
6. **Conventional commit, push, CI green, open a PR.** CI blocks the merge.

### PR titles: `type(scope): what changed`, from the reader's point of view. No phase numbers, no

issue-number soup (use `Closes #N` in the body).

### PR demo artifacts

Any PR that changes something a user can see MUST include a screenshot or short video of it, generated
from the slice's own acceptance test (`VIDEO=1 npx playwright test <path>` records a `.webm` under
`test-results/`). Upload to `files.jpc.io` and paste the permanent `/d/` URL:

```bash
FILE_PATH="test-results/<…>/video.webm"
FILENAME=$(basename "$FILE_PATH")
HASH=$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 5)
AWS_PROFILE=personal aws s3 cp "$FILE_PATH" \
  "s3://amplify-d1wnjkkkrwiiql-mai-imagehostbucketaac3bfe7-aark0f5h8nw8/public/public/${HASH}-${FILENAME}" \
  --region us-west-2
echo "https://files.jpc.io/d/${HASH}-${FILENAME}"   # PERMANENT — the 307 on curl -I is expected
```

## Stack

- **Client:** Ionic 9 + React 19 + TypeScript (strict), Vite 8 (rolldown), react-router 6, Capacitor 8.
- **Backend:** AWS Amplify Gen2 — Cognito auth + AppSync (GraphQL) + DynamoDB. Lives in `amplify/`.
- **Hosting:** Amplify Hosting at `trove.jpc.io` (DNS on Cloudflare, DNS-only CNAME).

## The triage model (the product, in four rules)

1. A message becomes **seen** the moment its row is ≥60% on screen while its list is the page in front, app foregrounded — what is on screen at launch counts, no scroll needed (`useSeenObserver`; no dwell, lower rows wait up to 0.2 s so a screen turns top-down), or
   when it is opened — **the tap is the open** (`useInbox.open`), not a render of the message view:
   a quick open-and-back gives that view no render while it is the current route, which is how a
   message used to come back unread (CI caught it; `ionViewWillEnter` and `location.key` both failed
   to fix it). The message view marks once per mount as well, for a link, a reload or a deep link — but only after the person has interacted with the screen (scroll, touch,
   pointer or key; `usePresence`), and never while the row is under the sweep pill. A list Ionic
   keeps mounted behind another page never reads itself until it is in front. **Seen is client-side and per session** (`src/state/seen.ts`,
   `seenSession.ts`: an in-memory set, no network, empty again when the app is killed). A seen row is the
   SAME row — same height, same lines — with a grey bar on its left edge and dimmed text; a kept row
   wears a purple bar and a filled bookmark; unread is a dot in the gutter. A row changing state must
   never move or grow under the reader's thumb (it used to condense and sprout a labelled pill). **Read** is a different fact: the provider's read state,
   synced both ways (`pushRead.ts` sends ours first, then `pullRead.ts` takes theirs for inbox rows
   with nothing of ours pending) and set when a message is opened.
2. **Kept** is the explicit "don't archive this" mark: swipe a row right, tap its bookmark, or Keep in
   the detail view. Kept rows carry a purple badge and stay in the inbox; the sweep never takes them.
3. Mail from a **KnownSender** (anyone the user has written to) is kept **at ingest**. The badge says
   "Kept · you've emailed them" so the rule is legible; one tap un-keeps it.
4. The **sweep handle** archives every `seen && !kept && !archivedAt` row at once. Every archive —
   sweep, row swipe, or detail — shows a 10 s **Undo** toast that restores exactly those rows **as
   unseen**, so the next sweep cannot take them again by habit. The restore write waits for the
   archive it reverses so the two can never land out of order.
5. A **mailbox clean-up** (You → mailbox → "Archive everything older than…") archives every inbox
   message of one mailbox received before a cutoff **at the provider** (Gmail `in:inbox before:`
   - `batchModify`; IMAP `SEARCH BEFORE` + MOVE to the archive folder), kept mail excepted, and
     marks Trove's own rows archived-and-mirrored (`nukeMailbox` mutation). The preview count is the
     provider's own (`countNuke` query): Trove holds a slice of a Gmail inbox, and counting the slice
     said "0 matches" to a person with years of older mail. Undo covers the rows Trove had loaded.
     The screen runs on the `nuke` machine (`src/state/nuke.ts`): pick → confirm → run → done.

   **Delete account** (You → Account) is the way out of Trove entirely: the `deleteAccount` mutation
   (same Lambda) runs `removeMailbox` over every mailbox of the caller's and deletes their known
   senders, then the client deletes the Cognito user itself (`deleteUser`) — data first, sign-in
   second, so a crash in between leaves an account that can simply run it again. App Review
   requires this of any app with sign-up (Guideline 5.1.1(v)). It runs on the `deleteAccount`
   machine (`src/state/deleteAccount.ts`).

6. **Writing mail**: Reply / Forward on every message and New message in the sidebar or header
   (plus **Reply all** when others were on the To/Cc lines — they land in Cc, never ourselves)
   open `/compose` (`src/features/compose`), which quotes the original from the inbox cache and
   sends through `sendMail` (Lambda `mail-send`: Gmail API `messages.send` with the `gmail.send`
   scope, SMTP via nodemailer for IMAP accounts, demo mailboxes send nowhere). Cancel asks before
   discarding anything typed (`useDraft.dirty`). Recipients become
   KnownSenders at once, so their replies are kept by default.

7. **Reading HTML mail**: a message the sender wrote in HTML renders through
   `src/features/message/HtmlBody.tsx`. `mailHtml.ts` sanitizes it first (DOMPurify: `script`,
   `style` blocks, `iframe`, `form` dropped; inline `style` kept but filtered declaration by
   declaration in `mailCss.ts` to layout, type and colour — nothing that positions out of flow or
   fetches; presentational attributes like `bgcolor`/`width` kept; links forced to
   `target=_blank rel=noopener`), renders it on its own light paper in both themes (senders write
   for white). **Images load as sent** — the owner's call (Dec-1): a "Show images" tap on
   every HTML mail was friction, not privacy they wanted. Plain-text mail keeps the `<pre>` body.

8. **Folders**: every synced mailbox lists its folders (Gmail: user labels; IMAP: the user's
   own folders) as `Folder` rows, refreshed each sync. **Move** on a message (page or pane) files
   it under one (`Message.folder` = the provider's id, `MOVE` event) — it leaves the inbox, is
   never swept, and the sync moves it at the provider once (`remoteFolder`, `pushFolder.ts`).
   `/folder/:mailboxId/:folderId` lists what is filed there with "To inbox" on each row; the full
   sidebar (≥1200) lists folders under their mailbox, the mailbox page lists them everywhere else.
   Each folder keeps **its own cursor** (`Folder.syncCursor`) and every sync pulls it as well as the
   inbox (`pullFolders.ts`), so mail a provider rule files straight into a folder shows up here,
   already filed. A folder that fails for its own reason still gets stamped (`touchFolder`) so it
   cannot stay "most due" forever and starve the rest; a quota wall ends the pass without stamping.

Writing has a lifecycle of its own — the `compose` machine (`src/state/compose.ts`): loading while
the quoted message and the identities resolve, `writing` (with the last send's error, if any),
`sending`, `sent`, or `unavailable` when the quote cannot be read. Whether anything was _typed_ is
the draft's own question (`useDraft` compares what it holds to the seed its URL implies), and those
edits outlive a remount (`draftEdits.ts`) so a tablet rotating keeps the draft.

The lifecycle is the `message` machine (`src/state/message.ts`); list helpers live in
`src/features/inbox/triage.ts`. Nothing in a component decides.

Pushes to the provider go in **batches of a hundred, recorded as each lands** (`pushBatches.ts`):
one call for everything meant a failure half way through left nothing recorded and the next pass
re-pushed the lot. Duplicate rows (two syncs overlapping once) are folded, not merely trimmed —
`dedupe.ts` keeps the copy carrying the most decisions and moves the others' Keep / archive / read /
folder onto it, so a decision never disappears with the row it was made on.

## Reads are light and remembered

**Bodies live in their own table.** `MessageBody` (same id as the Message) holds `body` /
`bodyHtml`; a `Message` row is small, so a list read (a DynamoDB scan in 1 MB pages) answers in
one page instead of six (150 KB bodies had made a 147-row inbox a 5.8 s launch). The sync writes
the body row right after the Message (`storeBodies.ts`; a body the table refuses is trimmed to
50 KB text) and **moves old bodies across 40 rows per pass** (`splitBodies`, idempotent) until
none are left; `Message.body` is optional and empty once moved. List reads (`listWhere`) still
select row fields only; the message page fetches `Message` + `MessageBody` together
(`getMessage`), and `useMessage` keeps the row's live triage state over the fetched body. A reply
quotes the fetched message, never a body-less list row (`useQuoted`). The react-query cache is **persisted**
to localStorage (`lib/persist.ts`: lists and small tables, never message bodies; `buster` bumps on
record-shape changes; `forgetCache()` on sign-out) so a launch paints the last-known mail at once,
then refetches.

## A draft can attach files

The paperclip sits at the end of the From line (`AttachButton`, a real file input behind the glyph so
the platform picker — and a phone's camera roll — opens). Each pick uploads as it is chosen to
`outgoing/{entity_id}/<draftId>/<ts>-<name>` in the storage bucket (`useAttachFiles`; the writer's own
folder by Cognito identity, the mail function may read and delete), and the draft names it in
`attachments` as JSON text `[{key, name, mime, size}]` — so a saved draft keeps its files too.
`DraftFiles` shows them as the received message's chips with a way off (removing one deletes the
object). Over 20 MB total, `draftProblem` says by how much instead of letting the provider refuse.
`sendMail(attachments)` passes the text; the Lambda reads each object (`outgoing.ts`), hands the
bytes to the MIME builder, and deletes them once the mail is away. A one-week lifecycle rule on
`outgoing/` means a forgotten draft leaves nothing behind. In the fake backend a Vite alias swaps
`aws-amplify/storage` for `e2e/fake/storage.ts` (bytes in memory), so CI attaches files with zero AWS.

## Drafts: put down, kept, reopened as they were

Every compose URL carries `draft=<id>` (given on arrival by `useCompose`, only while the URL IS a
compose URL — Ionic keeps the page mounted through the transition away, when the location is already
the list's). The id is part of `draftKey`, so two new messages are two drafts. A dirty draft is saved
WHOLE as it is typed (`useDraft.set` → `draftStore.saveDraft`, localStorage `trove.drafts`, the
search stored without its `?`); `recallEdits` falls back to the saved snapshot, so a relaunch reopens
it as it was. Cancel on a dirty draft asks Mail's question — Delete Draft / Save Draft / Cancel —
Save only goes back (`park`), Delete forgets (`leave`); a send forgets too. `/drafts` (`DraftsPage`,
`useSavedDrafts` over `onDrafts`) lists them newest first with `draftRow` (recipient, subject, the
first line the writer typed — never the quote); Drafts sits under Archive on the Mailboxes screen and
in the sidebar with its count.

## Recipients are chips

To and Cc show Mail's chips: every complete entry on the line is a chip (name, else address; the
bare address as its title; × removes), only the text being typed is the field's own
(`AddressField` + `addressChips.ts`). The draft still holds the line as ONE string — the quote,
Send, `recipientsOf` and the tests read it that way; the row exposes it as `data-value` on
`compose-field-To` / `-Cc`, which is what the e2e steps assert (a chip has no `value`). A comma
or Enter commits, Backspace on an empty field takes the last chip back as text, blur commits an
address. Pane actions are icon-only ONLY in the 376px pane (768–1023); from 1024 the words return.

### Bcc, and where blind copies may appear

The "Cc/Bcc" pill opens both lines at once (Mail's way); `Draft.bcc` rides `sendMail(bcc)`.
`toMime` leaves the Bcc header OUT by default — SMTP delivers blind copies from the envelope
(`smtpSender` adds them to `envelope.to`), and a raw carrying them would show every recipient the
list. Gmail's API is the one exception: it delivers FROM the Bcc header and strips it, so
`gmailSender` builds its own raw with `toMime(msg, date, true)` when `msg.bcc` is non-empty
(nodemailer's `keepBcc` is a MimeNode flag set after `compile()`, not a composer option).

## A message shows the rest of its conversation

Not list-wide threading — the sweep's seen / kept model is per message and stays so — but under a
message's header, "N more in this conversation" (`ConversationStrip`): one line per other message,
oldest first, a tap opening it where this one is open (its own page on a phone, `?m=` in the pane
beside the list it lives in). `conversation.ts` decides what belongs together: Gmail's `threadId`,
else the root of `references` (first id) or the `messageId`; a message whose `references` name the
other's `messageId`; and — for mail whose headers do not say — the same subject past its Re:/Fwd:
prefixes with someone in common, which is how Mail threads without References. `useConversation`
pools the inbox, the archive and the mailbox's Sent folder (a thread is half one's own replies).
Fixtures: Mom's photos + John's Sent reply, John's Sent "climbing Saturday?" + Sam's reply.

## Asking for mail

The phone pulls down (`PullToRefresh`, Ionic's refresher on the scrolling `ion-content`). Beside a
sidebar that cannot work — the list column scrolls on its own and the refresher never fires — so from
768px the header carries a `RefreshButton` beside Edit, spinning on `useInbox().fetching` while the
check is in flight. Before this a wide screen had no way to ask for mail at all.

Both run `useInbox().checkForMail` (`checkForMail.ts`): the **`syncNow` mutation first** — the
`mail-sync` Lambda, called by AppSync with the caller's identity, syncs that person's mailboxes right
now (`syncOwned`, no push: they are looking at the list) — THEN the list and the mailboxes are
re-read, so what just arrived is in the list and the footer says "Updated just now". A check that
fails (offline, provider busy, a mailbox the schedule has mid-pull) still re-reads. The background
schedule is **every 15 minutes** (was 5: the ticks were most of what Trove cost to run, each one
reading every mailbox's rows); it now only bounds how late a push notification can be.

## The filter is on screen at every width

All / Unread / Kept / Seen is `?f=`, and it filters at every width, so it is shown at every width:
a segment over the list column beside the sidebar (`KindSegment`), and on a phone, where the
control is the bottom bar's sheet, a line under the header while one is on, with Show all
(`KindNote`). It used to exist only on a phone, so a filtered link opened on a laptop showed 4 of 14
messages with nothing on screen to say why. In the 288px iPad-portrait column Ionic's own segment
padding cut "Unread" to "Unre…"; the words get that room instead. Ionic's `ionChange` does not
reach React in jsdom: the value mapping is `pickedKind`, tested pure, and the click is an e2e step.

## A reply's quote is a quote

The writing field holds only what you type; the message being answered shows under it with a rule
down its side and its words in grey (`ComposeBody`, `quoteSplit`). The draft still stores ONE body,
the typed part then the quote byte for byte, so sending and saving are unchanged. The quote is fixed
when the draft opens and peeled off the body's end (`typedPart`) rather than re-split per keystroke:
a fresh split reads blank lines typed at the end as the quote's own and drops them from the field
mid-typing. "Edit quoted text" folds the quote back into the field, markers and all. A body with
writing under the quote (bottom-posting) is left whole.

## Notifications: keeps only, by default (iPhone)

The sync function decides, after each scheduled pass (`mail-sync/handler.ts` → `notifyOwners`; a
`syncNow` pull never notifies):
what arrived (`pullNew` → `FreshMail`, never a mailbox's FIRST pull, which is an import), unread and
under 30 minutes old (`worthTelling`), per person, per phone, per that phone's prefs (`PushDevice`
row: `notify` / `badge` = KEEPS | ALL | OFF, default KEEPS). `pushPlan.pushFor` is the rule: Keeps
only banners mail from people you've written to (kept at ingest); a pass makes ONE banner however
much arrived ("3 new from people you know — Priya, Sam and 1 more"); a tap opens the message when
the banner is about one (`messageId`), else the inbox. The badge is unread keeps (or all unread).

- **APNs**: token auth, `apns.ts` over node http2, key `48U6Y7P25Z` — PRODUCTION-only and
  topic-specific to `com.johncorser.trove` (Apple only allows a per-app key per environment).
  Secret `APNS_KEY` at `/amplify/shared/d3nykv28897z4c/APNS_KEY` (prod) and
  `/amplify/trove/xss-sandbox-b213175554/APNS_KEY` (sandbox), account `personal`. A token Apple
  calls gone (410, or 400 BadDeviceToken) is deleted. An unresolved secret is a placeholder
  string, not unset: `apnsFromEnv` accepts only a PEM key, so a stack without one sends nothing.
- **Client** (`features/notify`): permission is asked ONLY by "Turn on notifications" in Settings.
  The badge plugin asks iOS itself the first time it sets a number, so `BadgeSync` mounts only once
  permission is granted (on the simulator it put iOS's prompt up at sign-in). Sign-out deletes this
  phone's row first; Delete account purges every row (`deleteAccount.purge`). With Trove open, a
  notification only moves the badge (`presentationOptions: ['badge']`).
- **Verify on the simulator** without Apple: `xcrun simctl push <udid> com.johncorser.trove p.apns`
  with the payload `payloadOf(pushFor(...))` builds — banner, tap → message, badge. Build it
  ad-hoc signed (`CODE_SIGN_IDENTITY=-`), not `CODE_SIGNING_ALLOWED=NO`, or no entitlements ride.
  A simulator token is 160 hex and sandbox-only: real APNs delivery needs a TestFlight device.

## Search is the way back — and it reaches the mail server

The field narrows the list in hand at once (`matching()` on sender, address, subject and preview;
the words live in `?q=`), and once the typing pauses (400 ms, `useDebounced`) the **mail server is
asked too**: the `searchMail(query, mailboxId?)` query (mail-send Lambda, `search.ts`) runs Gmail's
own search (`q=` — it reads bodies) or an IMAP `TEXT` search per word over INBOX, the archive folder,
Sent and the mailbox's folders (`gmailSearch.ts`, `imapSearch.ts`, `searchWords.ts`), in every mailbox
of the caller's or the one named. **A hit Trove never pulled is imported as a real row** (archived or
filed as the provider has it, kept when its sender is known — `searchCollect.ts`, `createMessageRow`
with a place), so it opens, keeps, archives and restores like any other; a hit Trove holds answers as
its own row. Per mailbox: 25 rows, 12 of them new, inside a 22 s budget (AppSync gives a resolver
30 s) — newest first, so what the budget cuts is the oldest. IMAP searches every folder **on its own
connection at once** (`pool`, 4 sessions; a session's open folder is state, so one cannot serve two
folders) and loads one hit at a time per session; Gmail loads 4 at a time; the caps are one shared
`Quota` across them. iCloud measured: ~22 s serial → ~6 s parallel. A mailbox that fails adds nothing and the
others still answer. Demo mailboxes have no provider: the fake's `searchMail` searches the store's
bodies and imports `e2e/fake/remote.ts`, mail that exists only "at the provider".

On the client (`searchApi.ts`): `useServerSearch` → `withHits` joins the finds to the list, newest
first, the list's own row winning (its live triage state); a found row also joins the loaded list it
belongs to (`mergeHits`), and triage patches reach the search cache (`SEARCH_LISTS`), so a Keep on a
hit sticks. A row from elsewhere wears where it lives beside the sender (`placeOf` → `row-place`:
"Archive", "Receipts", "Sent"; nothing for the list's own rows). `SearchStatus` says "Searching your
mail…" under the rows and in the empty state until the answer lands, or that the server didn't answer;
hits vanish the instant the field is cleared. The scope is `searchScope`: every mailbox from All
Inboxes, the chip's mailbox under a chip, the folder's mailbox in a folder.

With no Trash and a sweep that archives what you have seen, the Archive is where a message GOES — so
when the server cannot be reached, a search still says what the same words find in the archive list
Trove holds (`useOtherMatches`, `OtherMatches`: archive matches the list does NOT already show), one
line under the rows and in the empty state, leading to `/archive?q=…`.

## The foot of a list says where the mail stands

`ListStatus` ends every list with Mail's own line — "14 messages · Updated just now" — built by
`listFoot.ts` (`lastSyncOf` takes the newest `lastSyncedAt` across the mailboxes in view;
`syncedLabel` uses Mail's thresholds: just now under a minute, minutes under an hour, the time of
day today, the date before that). It is the one place the app says the sync is alive, and it reads
as the end of the list rather than a banner. (The helper file is `listFoot.ts`, not `listStatus.ts`:
a case-insensitive filesystem cannot hold that beside `ListStatus.tsx`.)

## Offline is said in place

`useOnline` follows the browser's online / offline events (false is reliable, true only means "not
known to be off"); `OfflineNote` puts one quiet line under the list header while there is no network
— the list is what was last synced (the persisted cache), and a write made now is rolled back with a
toast. Writes are not queued; the note says so before the first tap, instead of the toast after it.

## Choosing several messages (Mail's Edit)

The left swipe carries TWO actions, as Mail's does: the read state and Archive, with Archive at the
far edge so a long swipe still archives and nothing else can be hit by accident (the second action of
a side is painted quieter for the same reason). The right swipe is Keep / Restore.

`state/select.ts` is the machine (off / active + chosen ids; `ALL` on a full list clears it, on an
empty one does nothing), `useSelection` the hook: it holds the reducer and the bulk verbs — Archive
hands every chosen row to the ONE undoable `archiveMany` (so a ten-row archive is one toast with one
Undo), Keep skips what is kept already, Unread skips what is unread and un-sees the rest. Each verb
leaves select mode, because the list under it has changed. "Edit" sits in the header at every width
(`EditEnd`), with "All"/"None" replacing the back button and the count replacing the title; the verbs
sit in a bottom bar (`SelectBar`, `ListBottom` chooses it over the phone's filter bar) at every
width, as Mail does on both iPhone and iPad. A row being edited drops its routerLink (a tap picks it,
`role="checkbox"` + `aria-checked`), suspends its swipes, and mounts none of its own actions
(`RowActions`); the sweep pill hides, so there is one floating control at a time.

## A mailbox's folders fold away

On the Mailboxes screen each mailbox's folder card has its section header as the fold control
(`FolderCards`: a chevron, the name, and while folded what is behind it — "3 folders"): a mailbox
with ten folders should not cost ten rows of the first screen. Open is the default; the person's own
arrangement is remembered on the device (`state/collapsed.ts`, localStorage
`trove.collapsedMailboxes`, read once by `useCollapsed` and written on every toggle), so a relaunch
finds the screen as they left it. `aria-expanded` says which it is.

## Sent is a folder of every mailbox

The sync lists the provider's Sent folder first (IMAP: the `\\Sent` special-use or a conventional
name; Gmail: the `SENT` label) as a Folder with `role: 'sent'`; its mail is pulled like any folder's
and shows under the mailbox on the Mailboxes screen, the sidebar and the mailbox page. In that list a
row's first line is who received it ("To Mom", `useAddressee` — everyone on To but you), since the
sender is always you. What Trove sends lands there on the next pull (Gmail labels it SENT itself;
SMTP appends a Sent copy).

## Unsubscribe, Mail's way

The sync keeps `List-Unsubscribe` / `List-Unsubscribe-Post` on the Message (`unsubscribe`,
`unsubscribePost`); a message carrying one shows Mail's line above the paper — "This message is
from a mailing list. Unsubscribe" (`UnsubscribeBanner`). The `unsubscribe(messageId)` mutation (mail-send
Lambda, `unsubscribe.ts`) does what Mail does, in order: a one-click POST (RFC 8058) silently, else an
unsubscribe email sent from the mailbox silently, else it returns the list's https page for the client
to open; `""` means done. The fake answers `""`; the Daily Brief fixture carries a header.

## Attachments: listed on the row, fetched on tap

The sync writes the files that came with a message as JSON text on the Message (`attachments`:
`[{name, size, mime, part}]`, `attachments.ts`); the bytes stay at the provider. `part` is what finds
them again — Gmail's `attachmentId`, or the attachment's index in the parsed IMAP message. The list
row shows Mail's paperclip (`row-clip`), the message shows Mail's file chips under the header
(`Attachments.tsx`: glyph, name, size). An image shows ITSELF: `AttachmentThumb` puts the signed link in an `<img>` for the first four image attachments (`useAttachmentLink`, cached 45 min per message + part, the
link lasting an hour — so the thumbnail costs nothing a tap would not have cost, and a photo dump
names the rest rather than fetching twenty). Bytes that will not load fall back to the glyph.
A tap calls the `attachmentUrl(messageId, part)` query
(mail-send Lambda, `attachmentUrl.ts`): the owned message, the named file, the bytes from the
provider (`attachmentBytes.ts` — Gmail's attachment endpoint; IMAP re-reads the message where the
provider has it, by Message-ID, and parses it), parked in the `troveAttachments` bucket under a
one-day lifecycle rule, and a signed link good for an hour comes back. The client opens the TAB
FIRST and sends it to the link when it arrives (`browserOpener`) — Safari refuses a `window.open`
that waited on the network. A demo mailbox (no secret) gets a data: URL that says so. Rows synced
before this have no `attachments` (null = none); the fake serves `/__attachment/<name>` and Mom's
photos + Priya's roadmap carry files in the fixtures.

## A mailbox can leave, and a bad connect is not a dead end

`removeMailbox(mailboxId)` (served by the nuke Lambda, no provider built — the credentials may be
the very problem) deletes the mailbox's messages + bodies, folders, secret, then the Mailbox row,
in that order (a crash mid-way leaves a removable mailbox, never orphans); the client drops its rows
from every cache (`useRemoveMailbox`). The mailbox page offers it under the clean-up, behind an
alert. A connect whose FIRST pull fails (Dec-1: John added a Google account with Gmail disabled —
"Mail service not enabled") still returns the mailbox, in ERROR with `plainError(...)` (one
sentence, not Gmail's JSON) on it; the Gmail callback lands on that mailbox's page, where the reason
and Remove are. Before this, the error was a toast of JSON and nothing to do about it.

## Trove as a tool: the MCP server (`mcp/`)

`npm run mcp` serves Trove over MCP (stdio): `trove_mailboxes`, `trove_inbox`, `trove_archive_list`,
`trove_search` (the server search), `trove_read`, `trove_triage`, `trove_send` — each the app's own
GraphQL read or write, as the signed-in account (`mcp/auth.ts`: refresh token, password, or a macOS
Keychain item; `mcp/config.ts`: production endpoints unless overridden). Tool text shapes live in
`mcp/text.ts`, handlers in `tools.ts` / `toolsWrite.ts`, inputs in `schemas.ts` (zod's v4 API from
`zod/v4`, which renders its own JSON Schema), the tool table in `toolList.ts`, wiring in `server.ts`
— the SDK's **low-level `Server`** with plain JSON Schema, on purpose: `McpServer.registerTool`'s
zod-typed generics need zod 4 as the direct dependency, and Amplify's bundled constructs pin zod
3.25.17 (`npm ci` refuses the lockfile otherwise). Gates apply (lines, Halstead, knip, jscpd,
`typecheck:mcp`); `server.test.ts` runs the real protocol over an in-memory transport against the
e2e fake. The fake resolves ONE operation per document, so `getMessage` and `getMessageBody` are two
queries.

## The MCP connector (`amplify/functions/mcp`, `/connect/mcp`)

The same MCP tools over HTTPS for claude.ai's custom connectors: a Lambda Function URL (public by
design — the gate is inside) serving OAuth 2.1 discovery, dynamic registration, `/token` (PKCE S256,
rotating refresh tokens, every token stored as a SHA-256 hash in `McpGrant`, a function-only model)
and `/mcp` behind a bearer token. The **authorization endpoint is Trove's own page**
`/connect/mcp` (`features/connect`, `state/connect`): the person is signed in however they sign in,
reads what is asked, taps Approve; the page calls `approveMcp` with the session's Cognito refresh
token (from Amplify's localStorage key) and the server records the grant — so the connector later
acts as that person through the normal userPool API (`mcp/` reused unchanged, one stateless
`WebStandardStreamableHTTPServerTransport` per request, JSON replies). Codes go only to Claude's
callbacks or loopback (`redirects.ts`, checked server-side at approval and client-side for the words
on screen). The issuer is each request's Host (no env cycle through the Function URL). Verify a
deploy by the denial: anonymous `POST /mcp` → 401 with `WWW-Authenticate: Bearer resource_metadata=…`.
Follow-up: a Settings list of grants with Remove (today a grant is revoked by deleting its row).

## Functions and the data layer (learned live, keep these)

- **Never send `null` on a create.** An absent attribute reads as null everywhere, but a null SENT is
  stored as a DynamoDB NULL and `attributeExists` counts it as present — the inbox reads
  `folder: { attributeExists: false }`, so `folder: null` on new rows hid every new inbox message for
  19 hours (Dec 22, all users; 144 rows repaired by hand). `createMessageRow` strips nulls
  (`withoutNulls`), and the fake backend mirrors DynamoDB: a written null exists, an update with null
  REMOVES, fixtures omit what an inbox row never carries.
- **A function cannot read `Mailbox.owner`.** The field's rule is owner-only, so an IAM reader gets
  nothing back and `row.owner !== caller` is "not found" for everyone (Send and the clean-up both
  failed this way). A filtered `list` is no better: it is a scan, and DynamoDB applies `limit`
  before the filter. Ownership is checked by QUERYING the `owner` index — `ownedMailbox()` is the
  one place that does it; connect's reconnect lookup uses the same index.
- **AppSync names the field at the top level**: `event.fieldName`, not `event.info.fieldName`. A
  function serving two operations must branch on the destructive one explicitly and default to the
  safe one (`nuke-mailbox/handler.ts`); reading the wrong key once turned a preview COUNT into the
  clean-up running on a real inbox.
- **Adding a secondary index REPLACES the table in sandbox** (`replaceTableUponGsiUpdate: true` in
  the sandbox template; branch deploys set it `false` and update in place). Mailbox rows were lost
  once; the recipe is `npm run seed` for the demo rows, then `put-item` the provider mailboxes back
  from their `MailboxSecret` rows (same ids, so the orphaned Message rows reattach).
- After any schema deploy, regenerate `amplify_outputs.json` (`npm run e2e-config`) AND
  `e2e/fake/amplify_outputs.fake.json` (`npm run fake:outputs`) before trusting the client.
- **The clean-up counts and archives at the provider**, not in Trove's rows: Gmail's INBOX for the
  connected account held 14 messages (all recent) when its owner expected thousands — the thousands
  were in other labels. Say "inbox at Gmail" when the number surprises someone.

## Amplify auth contract

- **Every model is owner-scoped** (`allow.owner()`, userPool). There is no guest read surface — an
  inbox is private by definition. `src/lib/dataClient.ts` always sends `authMode: 'userPool'`.
- The welcome screen is the only signed-out surface; everything else sits behind `RequireAuth`.
- Cognito sessions are long-lived (10-year refresh token, 1-day access/ID) via the CFN escape hatch in
  `amplify/backend.ts`.
- The seed (`amplify/seed/seed.ts`) signs in as the test account and owns the demo rows; e2e signs in
  as the same account, so acceptance tests read REAL seeded data.

## Code organization (vertical slices)

Features live under `src/features/<feature>/`; tests are colocated. Conventions:

- **`useX.ts`** — hooks hold all logic/orchestration; client state via Context + Hook + Provider.
- **`xApi.ts`** — all server state through react-query wrapping the Amplify client. No fetches in
  components. **Writes are optimistic cache updates with row-scoped rollback (`src/lib/listMutation.ts`), never
  `invalidateQueries` refetches** — the read path reconciles on focus/reconnect, and every read passes
  through the **pending-write ledger** (`writeLedger.ts`) first: the inbox polls every minute and
  refetches on every new observer, so a read that started before our write landed could answer with
  the old row and undo a decision already on screen. Our value stands until the server's agrees.
  One exception,
  and only this one: the mailbox clean-up (`nukeApi.ts`) archives server-side in chunks, so a
  **failure** can be partial in a way the client cannot compute — its `onError` refetches both
  lists rather than guessing. Its success path is still a plain optimistic move.
- **`X.tsx`** — components only render.
- **`x.ts`** — pure helpers for non-trivial logic (unit-testable, keeps files short).
- **`X.css`** — consume `--tv-*` design tokens from `src/theme/variables.css`; never hardcoded hex/px.

Every data screen renders through `LoadState` (loading / retryable error / empty / ready). Every
fetch hook returns `isError` + `refetch`.

## UX evidence

`npm run tour` (`e2e/tour.mjs`) drives the real app against the fake backend through every screen
at phone, tablet and desktop sizes, light and dark, and writes stills + a video per viewport to
`review-evidence/`. Run it on the Mac mini (`~/repo/trove`) after any visible change and hand the
folder to a fresh reviewer; two rounds of that found the swipe-back gesture collision, the
router wedge on the first-visit path, the phone row clipping and the drag-label occlusion. Stills
and video come from separate browser contexts (a recording context leaves a stale strip in
screenshots), each still waits for Ionic's page transition to finish, and every still is captured
with an explicit full-viewport **clip** — a plain capture in a mobile-emulated context can stitch a
stale tile into the frame (it drew a phantom second search field on the iPad folder screen, which
cost two review rounds before being traced to the screenshot, not the app).

## Reachable without a pointer

The triage loop works on a keyboard alone, and every state a tint carries is also said in words:

- ↑/↓ (and j/k, e, Esc) **move focus** and scroll the row into view, not just a highlight; the open
  row carries `aria-current` (`focusRow.ts`, `useInboxKeys.ts`).
- Per-row **Archive** is always in the layout and the accessibility tree, painted on hover, focus or
  selection — a swipe is one way to reach it, never the only one.
- The row's trailing action (Keep / Restore) sits **beside** the row's link, never slotted into it:
  Ionic puts its `end` slot inside the item's own anchor, and a button inside a link is ambiguous.
- The sweep pill is a **live region**: how many the next sweep would take is announced as it changes.
- **Send** keeps its place in the tab order when the draft is not sendable, and points at the line
  that says why (`aria-describedby`); it only truly disables while a send is in flight.
- Auth, sign-up, reset and Connect-a-mailbox are **real forms**: Enter in any field submits.
- The wide-screen rail opens with a **skip link**, and closing the compose pane puts focus back
  where it came from (`useReturnFocus.ts`).

### Drafts wear the mail shell

A screen reached from the same sidebar must not be a different app. Drafts is `.inbox__list` with
`messageRow.css` rows (`DraftItem`), not an inset list: the avatar carries compose's pencil, the top
line is the recipient and when it was put down, then the subject, then the first line typed. Three
traps, each found by measuring:

- A draft with nothing typed yet came back **16px shorter** than its neighbours, so `draftRow`
  always returns a third line ("Nothing written yet"). A list whose rows change height by content
  reads as broken, not as empty.
- A mail row hides its lane button on a phone and beside a pane, because Keep has other homes.
  Deleting a draft has only the swipe, and **a gesture is not an affordance**, so the bin stays at
  every width (`.row.row--draft button.row__draft-bin`, specific enough to beat those media rules).
  It costs nothing: the 44px lane is already reserved.
- The lane button had 10px of side padding, so at a 28px lane its 20px box left the 20.8px glyph
  **zero width**, and a flex child with no minimum obliged — the bin, and every desktop row's KEPT
  BOOKMARK, were there, measurable, clickable, and invisible. The lane is now 32px, the button has
  no side padding, and the glyph is `flex-shrink: 0`: if it does not fit, the lane is wrong.

A wide screen opens a draft in the **pane beside the list** (`/drafts?draft=…&compose=1`), the same
place a reply opens from the inbox, so writing never costs the reader the list they were in. A phone
has no pane, so a row is a page; a window narrowed under an open draft sends it to its own page
rather than letting it vanish. Two traps here, both found by opening a REAL saved draft rather than
a hand-seeded one:

- A saved draft is keyed by **every param that seeds it** (`draftEdits.draftKey`), never by the bare
  `?draft=` id. Comparing the id to a stored key matches nothing, so the open row never highlighted.
- The stored search is whatever URL the draft was last written at, which on a wide screen already
  carries `compose=1`. Appending it gave `?compose=1&compose=1`, a different draft identity.

- **iPad portrait list (768–1023)**: measured before the fix, text had 192 of the 320px column and
  11 of 14 subjects were cut. The avatar goes there, as in Mail's own iPad list (the unread dot and
  the edge bar already say what the row is), the lane is 32px and the top line's gap 8px: 252px for
  text, no sender clipped.

### One noun, one verb, one name

- The thing in a row is a **message**, everywhere the app speaks (`triage.messages`). Toasts said
  "emails" while the foot of the same list said "messages" and the sweep said "seen".
- **Keep** is a toggle whose word never changes; `aria-pressed` and the filled bookmark carry the
  state. It used to rename itself "Kept" and become a solid purple pill — the loudest thing on the
  page was a state, not a verb, and a button that renames itself is two buttons to a screen reader.
  "Unkeep" is gone: nobody's hands know that word.
- The unified list is **All Inboxes** at every width (`headingFor` no longer takes `rail`). It was
  "Inbox" beside a sidebar and "All Inboxes" on a phone: the same list, two names, and a reader's
  vocabulary changing with the device.
- A pane action spells its verb in full ("Mark unread"), with the short form only where seven
  buttons share 344px.

### A seen row keeps its dot, dimmed

The badge on the mailbox counts unread mail whether or not you have glanced at it. Dropping the dot
from a seen row while keeping the tally gave a list with 6 dots under a badge saying 14 — measured,
and the one combination that reads as a bug. The dot stays and loses its colour (`--tv-unread-dim`,
2.4:1 on the read tint against the fresh dot's 3.3:1). In the **Archive** the dot goes entirely and
the sender drops to 600: that is where done mail lands, so it must not be the loudest list in the app.

### The phone's search field is modal

It takes the rows' room, so it carries Cancel (`cancelMode`) — the x only clears the words, which
left the field holding 70px of list with no way to give it back. Beside a sidebar the field is
permanent furniture and has none. Ionic's searchbar props do NOT reach the DOM in jsdom (the same
trap as `disabled`), so the decision is tested as a pure helper and the behaviour in a real browser.

- An **action sheet's title** reads Ionic's `--ion-color-step-400`, whose fallback is #999 — 2.7:1
  on its own #F9F9F9 card, an AA failure, and the title is the message the sheet acts on. The token
  is set from `--tv-text-muted` in both themes (6.0:1 light, 6.3:1 dark); setting `--color` on the
  host does nothing for the title, only for the buttons.
- Row dividers stay a quiet `--tv-border` line. They are decorative boundaries (rows are told apart
  by their content and the seen tint), so the 3:1 non-text rule does not apply; the token is as dark
  as it can be before the list reads as a table.

## Layout

Phones (<768px) are shaped like **Apple Mail**, because that is what the owner's hands know. No tab
bar. The first screen is **Mailboxes** (`MailboxesScreen`, `/mailboxes`): All Inboxes (with its
unread count), each mailbox, Archive, then each mailbox's folders; a You button in the header and a
compose button in the bottom bar. A signed-in phone lands there (`redirectFor(status, path, phone)`);
beside a sidebar `/mailboxes` redirects to `/inbox` (`MailboxesRoute`). The list screen has
"‹ Mailboxes" at the left, the mailbox's name as the title ("All Inboxes" when every mailbox is in
the list), and a **bottom bar** (`ListFooter`): Filter (a sheet of kinds — All, Unread, Kept, Seen —
`kinds.ts`, kept in `?f=`), Search (shows the search field and focuses it), New message. The one
Trove feature left on the phone list is the **archive swiper** (sweep pill) — the owner's favourite.
The message page (`/mail/:id`) is Apple Mail's and nothing more: a header with the sender's initial,
name, "To: me ›" (a tap unfolds From / To / Cc — `MessagePageHeader`), ↑/↓ through the list in the
toolbar (`useAdjacent`), the body on one paper (`MessageArticle hideHeader`), and a bottom bar
(`PhoneMessageBar`): Archive (or Restore), Move (folder sheet, `moveButtons`), Reply (ONE sheet:
Reply · Reply All · Forward · Mark as Unread · Keep — Keep sits where Mail has Flag), New message.
Every body, HTML or plain text, sits on one edge-to-edge paper inside a **ZoomPane**
(`zoom.ts`, `usePinch.ts`): laid out at the sender's own width (`.mail__zoomed { width: max-content }`
— nothing caps a width, since capping images at 100% while a 600px table kept its own was exactly
what made a mail "not fit") and **scaled to fit** (`fitScale`, floored at `MIN_FIT` 0.45 so a stray
2000px image cannot smudge the text). A shell sized to the body's ON-SCREEN size means fit leaves no
blank band and nothing to scroll sideways into; the pane pans (`overflow: auto`) once zoomed past
fit — or when the fit is HELD at the floor (`overflows()`): a 3000px body at 0.45 is still wider than
the phone, and clipping it with no way in would be the same bug again. Pinch zooms, one finger pans, double-tap toggles fit / natural size — Mail's gestures.
Only a sender's OWN layout is measured that way: `width: max-content` applies via
`.mail__zoomed:has(.mail__body--html)`, because on a pre-wrap plain-text body it means "as wide as
the longest line, never wrapping" — a long paragraph laid out to 1200px and came back shrunk to half
size, smaller than the header above it (a fourth reviewer caught it, rightly, as the worst thing on
the screen). Text wraps; only layouts scale.
Two things learned live: the fit must be measured AGAIN when an image arrives (a newsletter sized by
a 600px image measures as fitting while that image loads, then overflows for good — hence the
`load`-capture listener and the ResizeObserver in `useRemeasure`), and the box must NOT have its
transform cleared to be measured (a transform never changes `scrollWidth`; clearing it let the
resize observer wipe the scale the instant React applied it).
**A launch resumes where you left off** (`state/lastScreen.ts`, written by every list screen,
read by `Home` and `redirectFor`; dropped on sign-out). From 768px (`useRailLayout`) a **sidebar** (New message, Inbox, Archive, every mailbox
as the filter, You) is the navigation — a compact icon rail (`--tv-rail` 72px) until 1200px, then
labels (240px). From 768px too (`useWideLayout`) the inbox splits into the **list column** (`--tv-list`, 320px;
400px from 1024px, 440px from 1200px) and a **reading pane**; a row opens as `?m=<id>` beside the list
(`useSelectedMessage`), so the list never leaves; **writing** happens there too (`/compose` redirects
to `/inbox?compose=1&…`, `ComposePane` takes the pane, the keyboard sleeps while a draft is open).
An iPad in portrait (768–1023) is the same split with a 320px list and the icon rail
(Dec-1: it had been a phone layout with a rail, and read as one). The sweep pill and the toast belong to the list column. The same
`MessageArticle` / `MessageActions` render on the page and in the pane; `useMessageView` is the one
hook behind both; `usePane` owns selection, the keyboard (↑/↓ e k Esc) and auto-close, and only the
page whose route is current reacts (Ionic keeps previous pages mounted).

## Design

Purple, friendly, calm. Tokens in `src/theme/variables.css`: `--tv-accent` #9066b5, `--tv-accent-strong`
#664897 (text), `--tv-unread` #1d8fb3 (fresh-mail bar, 3.6:1), text
#424154. Light + dark are both token sets; the user can force either in **You → Appearance**
(`html[data-theme]` + Ionic's `ion-palette-dark` class) or follow the OS. The mark is
`assets/logo.svg` (icons regenerate with `npm run gen:icons`).

## State is explicit

Every piece of UI state is a machine in `src/state/` — a discriminated-union state type and a pure
`transition(state, event)` with an exhaustive test (see `src/state/README.md`). Hooks dispatch events;
components render by `status`. When you find booleans and refs standing in for a lifecycle (busy +
error, a timer map, a "pending" flag), that is an implicit machine: lift it into `src/state/` first,
then build on it. Impossible combinations must be unrepresentable, not merely unlikely.

Five rules each cost a real bug before they were written down (detail in `src/state/README.md`):

- **Boot needs no navigation.** Where a launch opens is decided before the router mounts
  (`resume.bootPath` in `main.tsx`). Ionic in the native shell dropped the navigation that used to
  do it, leaving the URL on `/inbox` with Mailboxes on screen, so All Inboxes did nothing.
- **Decide from the lifecycle, not a boolean beside it.** `dirty` is false while a draft loads;
  `pane.paneStep` reads the `compose` state, so a saved draft is never deleted for being early.
- **Found is sticky** (`quote`): what a reply quotes cannot be taken away by a cache letting go.
- **Holds are released by cleanup** (`sweep` + `useSweepDrag`), never by the happy path alone.
- **Late results write against the present** (`useAttachFiles`, `useHandoff`): read the state
  when the result lands, and write nothing into a screen the person has left.

## Tests run against a fake backend in CI — and there is no such thing as a flaky test

- **CI never touches a real backend.** `npm run test:e2e:fake` starts `e2e/fake/server.ts`, a
  loopback-only Cognito + AppSync stand-in seeded from the SAME fixtures as the real seed, and runs
  every Gherkin scenario against it with zero AWS credentials. The main CI workflow uses only this.
- The real-backend suite (`npm run test:e2e` against your sandbox) is for development and the
  nightly `live-e2e` workflow, which deploys an ephemeral sandbox, seeds it, tests, and tears it down.
- **A test that fails intermittently is a bug, not noise.** It is never retried into green, skipped,
  or tagged flaky. Find the race (ordering, a wait on the wrong signal, shared state between
  scenarios) and fix the code or the test so it passes every time. `retries` in Playwright exist
  only to collect a trace on the first failure; a run that needed the retry is a failed run.
- Scenarios leave the data as they found it (every archive is undone and proven by reload), so the
  suite is order-independent and can run on one shared account.

## Quality gates (enforce them yourself — fix the code, never the gate)

- **No `any`, no written `unknown`** (eslint). Model the shape.
- **≤ 100 lines** per logic file (`check:lines`). Extract a real unit, don't compress.
- **≥ 80 % coverage** (statements/branches/functions/lines), **CRAP ≤ 15** per function.
- **No dead code** (knip), **no duplicate blocks** ≥ 8 lines / 70 tokens (jscpd), **Halstead
  difficulty ≤ 20** per function.
- **Every `.feature` maps to a CI matrix area** (`check:features`). Two Playwright projects:
  `mobile-chrome` runs everything except `@desktop`, `desktop-chrome` (1440×900) runs only those —
  the wide layout (reading pane, compose beside the list) is a user-visible surface of its own.
- **Honest e2e:** data flows assert on rendered real seeded data; the sweep scenario restores state
  via Undo so the suite leaves the inbox as it found it.
- Prettier clean, build green. `npm run quality` runs all of it; husky runs it on commit.

## Commands

```bash
npm run dev            # Ionic dev server on :5173
npm run quality        # the full gate
npm run test:coverage  # unit tests + coverage
npm run test:e2e:fake  # Gherkin acceptance against the fake backend (what CI runs; no AWS)
npm run test:e2e       # the same scenarios against YOUR sandbox (needs amplify_outputs.json + .env.local)
npm run fake:server    # just the fake backend, on http://127.0.0.1:8097
npm run fake:config    # write a fake amplify_outputs.json when none exists (CI / cold clone)
npm run e2e-config     # pull amplify_outputs.json from YOUR sandbox
npm run prod-config    # pull amplify_outputs.json from deployed main
npm run ensure-editor  # create the TEST_USERNAME Cognito account in the current pool
npm run seed           # reset the test account's demo inbox
npm run gen:icons      # regenerate every icon from assets/logo*.svg
```

`.env.local` (gitignored) holds `TEST_USERNAME` / `TEST_PASSWORD`; CI gets them from secrets.

## Definition of done

1. `npm run quality` green locally.
2. Gherkin scenarios + colocated unit tests added and passing.
3. Backend deployed + seeded if any Amplify model changed.
4. Conventional commit, branch pushed, PR open, CI green.
5. PR description includes a demo artifact for any user-visible change.
6. README updated if the feature list, how-it-works, or screenshots changed.

## Decisions

- **No guest surface.** Owner-scoped models only; the welcome screen is the one signed-out view.
- **Search asks the mail server.** Trove holds the recent inbox; the server holds the years. A search
  that only filtered Trove's rows told a person with a decade of mail "nothing matches".
- **Seen = dwell, not paint.** ≥60 % visible on the page in front, no dwell, no touch needed. A fling counts too (Undo covers it).
- **Default-keep is applied at ingest**, not inferred at render — so it is explicit, visible, undoable.
- **Demo mailbox first.** Real provider sync (Gmail via Pub/Sub watch, Microsoft Graph webhooks,
  IMAP IDLE) is a later slice of Lambdas writing straight to DynamoDB; the client never changes.
  Gmail's restricted scopes need Google's CASA assessment before >100 users.
- **Social sign-in later.** Apple/Google land via `loginWith.externalProviders`; a provider login may
  also auto-connect that mailbox (incremental OAuth), but identity and mailbox stay separate concepts.
- **Sequential e2e.** One seeded account, mutable state → `workers: 1`.
- **CI = fake backend.** Deterministic, credential-free, fast; the live suite runs nightly instead.
- **Flaky = broken.** No retries-to-green, no skips; a race is fixed at its cause.
- **One redirect, one direction.** `AuthRedirects` (beside the outlet) is the only thing that
  navigates on a session change, and only signed-in → off an entry screen. Signed-out users are
  never redirected: `RequireAuth` renders the welcome screen in place, so boot needs no navigation.
  Ionic keeps hidden pages mounted and drops navigations that land mid-transition — two redirects
  racing after sign-in wedged the router for the whole session (found by screenshot review Nov 29).
- **Pinned Amplify constructs.** `@aws-amplify/data-construct` is overridden to 1.17.3 and four exact
  devDependencies (`@aws-cdk/toolkit-lib` 1.16.0, `@aws-cdk/cloud-assembly-api` 2.1.1, `@isaacs/cliui`
  8.0.2) exist only so `npm ci` accepts the lockfile: newer construct tarballs bundle nested
  packages whose pins the bundle itself does not satisfy. Revisit when upstream fixes the bundle.
- **react-router 6 + Ionic 9.** The starter's current pairing; `useNavigate`/`Navigate`, no `history`.
