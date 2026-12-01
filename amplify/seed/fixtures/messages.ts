/** Demo inbox. Realistic mix: a few humans (some known), lots of noise. */
export interface MessageFixture {
  mailbox: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  snippet: string;
  body: string;
  /** Who else it was sent to, for reply-all (the demo account is john@…). */
  to?: string;
  cc?: string;
  /** The sender's HTML part, when they sent one (marketing mail, newsletters). */
  bodyHtml?: string;
  /** A mailing list's way out, as the header arrives. */
  unsubscribe?: string;
  unsubscribePost?: string;
  /** Filed under a folder of the mailbox (the Sent folder, for mail you wrote). */
  folder?: string;
  /** The files that came with it, as the row carries them (JSON text). */
  attachments?: string;
  /** Threading headers as received: the RFC 5322 id and the chain it answers. */
  messageId?: string;
  references?: string;
  receivedAt: string;
}

export const MESSAGES: MessageFixture[] = [
  {
    mailbox: 'work',
    fromName: 'Priya Natarajan',
    fromAddress: 'priya@acme-widgets.demo',
    subject: 'Q1 roadmap review — can you take the first 20 minutes?',
    to: 'John <john@acme-widgets.demo>',
    cc: 'Dana Kim <dana.kim@acme-widgets.demo>, Sam Okafor <sam.okafor@gmail.demo>',
    snippet: 'I want you to walk the group through the sync-engine plan before I cover staffing.',
    body: 'Hi John,\n\nI want you to walk the group through the sync-engine plan before I cover staffing. Twenty minutes, slides optional. Thursday 10am still work?\n\nPriya',
    attachments: JSON.stringify([
      { name: 'Q1-roadmap-draft.pdf', size: 1_284_311, mime: 'application/pdf', part: 'roadmap' },
    ]),
    receivedAt: '2026-11-29T15:42:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'Mom',
    fromAddress: 'mom@family.demo',
    subject: 'Thanksgiving photos',
    messageId: '<tg-2026-1@family.demo>',
    snippet:
      'Finally got the pictures off the camera. The one of you and the dog is going on the fridge.',
    body: 'Finally got the pictures off the camera. The one of you and the dog is going on the fridge. Call me this weekend?\n\nLove, Mom',
    attachments: JSON.stringify([
      { name: 'IMG_4471.jpg', size: 2_418_377, mime: 'image/jpeg', part: 'img1' },
      { name: 'IMG_4472.jpg', size: 2_201_904, mime: 'image/jpeg', part: 'img2' },
      { name: 'IMG_4480.jpg', size: 1_988_120, mime: 'image/jpeg', part: 'img3' },
    ]),
    receivedAt: '2026-11-29T14:05:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'Northwind Outfitters',
    fromAddress: 'deals@northwind-outfitters.demo',
    subject: 'Last chance: 40% off everything ends tonight',
    snippet: 'Your cart misses you. Free shipping over $50 — tonight only.',
    body: 'Your cart misses you. Free shipping over $50 — tonight only. Shop the sale before midnight.',
    bodyHtml:
      '<div><h2>40% off everything</h2>' +
      '<img src="https://trove.jpc.io/demo/sale-banner.svg" alt="Winter sale banner" width="600">' +
      '<p>Your cart misses you. <strong>Free shipping over $50</strong> — tonight only.</p>' +
      '<p><a href="https://northwind-outfitters.demo/sale">Shop the sale</a> before midnight.</p>' +
      '<script>alert(1)</script></div>',
    receivedAt: '2026-11-29T13:30:00Z',
  },
  {
    mailbox: 'work',
    fromName: 'Jira',
    fromAddress: 'jira@acme-widgets.demo',
    subject: '[ACME-2291] Sync worker retries exhausted — reopened',
    snippet: 'Dana Kim reopened ACME-2291 and assigned it to you.',
    body: 'Dana Kim reopened ACME-2291 (Sync worker retries exhausted) and assigned it to you. View the issue in Jira.',
    receivedAt: '2026-11-29T12:12:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'Sam Okafor',
    fromAddress: 'sam.okafor@gmail.demo',
    subject: 'Re: climbing Saturday?',
    messageId: '<climb-2@gmail.demo>',
    references: '<climb-1@trove.demo>',
    snippet: 'In. I booked the 9am slot — bring the rope, mine is shredded.',
    body: 'In. I booked the 9am slot — bring the rope, mine is shredded. Coffee after?\n\nSam',
    receivedAt: '2026-11-29T11:48:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'The Daily Brief',
    fromAddress: 'newsletter@dailybrief.demo',
    subject: 'Saturday: markets, a rocket, and the week in five charts',
    snippet: 'Good morning. Here is what mattered this week, in five charts and one longer read.',
    body: 'Good morning. Here is what mattered this week, in five charts and one longer read. Markets closed higher…',
    bodyHtml:
      '<div><p>Good morning. Here is what mattered this week, in five charts and one longer read.</p>' +
      '<ul><li>Markets closed higher.</li><li>A rocket landed itself, again.</li></ul>' +
      '<blockquote>The week in one line: everything compounds.</blockquote></div>',
    unsubscribe:
      '<mailto:leave@dailybrief.demo?subject=unsubscribe>, <https://dailybrief.demo/u/42>',
    receivedAt: '2026-11-29T11:00:00Z',
  },
  {
    mailbox: 'work',
    fromName: 'GitHub',
    fromAddress: 'noreply@github.demo',
    subject: '[acme/sync-engine] PR #412 approved: backoff jitter for IMAP IDLE',
    snippet: 'dkim approved your pull request. 2 checks passed.',
    body: 'dkim approved your pull request #412 (backoff jitter for IMAP IDLE). 2 of 2 checks passed. Ready to merge.',
    receivedAt: '2026-11-29T09:27:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'City Power & Light',
    fromAddress: 'billing@citypower.demo',
    subject: 'Your November statement is ready',
    snippet: 'Amount due $84.12 by December 15. Autopay is on, no action needed.',
    body: 'Your November statement is ready. Amount due $84.12 by December 15. Autopay is on — no action needed.',
    receivedAt: '2026-11-28T23:10:00Z',
  },
  {
    mailbox: 'work',
    fromName: 'Dana Kim',
    fromAddress: 'dana.kim@acme-widgets.demo',
    subject: 'Heads up before Thursday',
    snippet:
      'The staffing slide has numbers that do not match the budget doc. Want to sync 15 min tomorrow?',
    body: 'Heads up — the staffing slide has numbers that do not match the budget doc. Want to sync 15 min tomorrow before Priya sees it?\n\nDana',
    receivedAt: '2026-11-28T21:55:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'Luma',
    fromAddress: 'events@luma.demo',
    subject: 'Reminder: Indie Dev Meetup is tomorrow',
    snippet: 'Doors at 6:30pm. Add it to your calendar so you do not miss it.',
    body: 'Reminder: Indie Dev Meetup is tomorrow. Doors at 6:30pm at The Loft. Add it to your calendar.',
    receivedAt: '2026-11-28T19:00:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'Stripe',
    fromAddress: 'receipts@stripe.demo',
    subject: 'Your receipt from Storyteller Books ($12.99)',
    snippet: 'Thanks for your purchase. This receipt is for your records.',
    body: 'Thanks for your purchase from Storyteller Books. Amount: $12.99. This receipt is for your records.',
    receivedAt: '2026-11-28T16:21:00Z',
  },
  {
    mailbox: 'work',
    fromName: 'Workday',
    fromAddress: 'noreply@workday.demo',
    subject: 'Action required: complete your benefits enrollment by Dec 5',
    snippet: 'Open enrollment closes soon. Review your elections to avoid defaulting to last year.',
    body: 'Open enrollment closes December 5. Review your elections in Workday to avoid defaulting to last year.',
    receivedAt: '2026-11-28T14:02:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'Figma',
    fromAddress: 'team@figma.demo',
    subject: 'What is new in Figma this month',
    snippet: 'Variables got smarter, dev mode got faster, and we shipped the thing you asked for.',
    body: 'Variables got smarter, dev mode got faster, and we shipped the thing you asked for. Read the November release notes.',
    receivedAt: '2026-11-27T18:40:00Z',
  },
  {
    mailbox: 'work',
    fromName: 'Priya Natarajan',
    fromAddress: 'priya@acme-widgets.demo',
    subject: 'Nice work on the IMAP backoff fix',
    snippet:
      'Saw the PR. That is exactly the kind of boring fix that keeps pagers quiet. Thank you.',
    body: 'Saw the PR. That is exactly the kind of boring fix that keeps pagers quiet. Thank you.\n\nPriya',
    receivedAt: '2026-11-27T15:15:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'John',
    fromAddress: 'john@trove.demo',
    to: 'Mom <mom@family.demo>',
    subject: 'Re: Thanksgiving photos',
    messageId: '<tg-2026-2@trove.demo>',
    references: '<tg-2026-1@family.demo>',
    snippet: 'Framing the one with the dog. Call you Saturday?',
    body: 'Framing the one with the dog. Call you Saturday?\n\nJohn',
    folder: 'Sent',
    receivedAt: '2026-11-29T15:10:00Z',
  },
  {
    mailbox: 'personal',
    fromName: 'John',
    fromAddress: 'john@trove.demo',
    to: 'Sam Okafor <sam.okafor@gmail.demo>',
    subject: 'climbing Saturday?',
    messageId: '<climb-1@trove.demo>',
    snippet: 'Wall opens at 9. In?',
    body: 'Wall opens at 9. In?\n\nJohn',
    folder: 'Sent',
    receivedAt: '2026-11-29T09:30:00Z',
  },
];
