# Trove MCP server

Trove as a tool for agents (Claude Code, Claude Desktop, anything that speaks MCP): read the
inbox and the archive, search at the mail server, open a message, keep / archive / mark it, send.
Every call is the app's own read or write, made as your account — the sync mirrors a triage verb
to Gmail / IMAP on its next pass, exactly as a swipe in the app would.

## Tools

| Tool                 | What it does                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| `trove_mailboxes`    | Connected mailboxes, sync state, any error                                                           |
| `trove_inbox`        | The inbox Trove holds (`kind`: all / unread / kept; one `mailboxId` or all)                          |
| `trove_archive_list` | What the sweep has archived                                                                          |
| `trove_search`       | Search **at the mail server** — bodies, Archive, Sent, folders; hits Trove never pulled are imported |
| `trove_read`         | One message: headers, body as text, links, attachments, and what a reply needs                       |
| `trove_triage`       | `archive` / `restore` / `keep` / `unkeep` / `read` / `unread` on messages                            |
| `trove_send`         | Send from a mailbox (pass `inReplyTo` / `threadId` from `trove_read` for a reply)                    |

## Credentials (environment)

One of, in this order:

- `TROVE_REFRESH_TOKEN` — the 10-year refresh token the web app keeps. Works for any sign-in
  (email, Apple, Google). Get it from trove.jpc.io, DevTools console:
  `Object.entries(localStorage).find(([k]) => k.endsWith('.refreshToken'))[1]`
- `TROVE_USERNAME` + `TROVE_PASSWORD` — an email-and-password sign-in.
- `TROVE_KEYCHAIN_ACCOUNT` — macOS: the Keychain item `trove.jpc.io.refreshToken` for that
  account (`security add-generic-password -U -a <account> -s trove.jpc.io.refreshToken -w <token>`).

Endpoints default to production; `TROVE_GRAPHQL_URL`, `TROVE_COGNITO_URL`,
`TROVE_COGNITO_CLIENT_ID` point it elsewhere (the e2e fake, a sandbox).

## Run

```sh
npm run mcp            # stdio; from a clone of this repo with node_modules installed
```

Claude Code (`~/.claude.json` or a project `.mcp.json`):

```json
{
  "mcpServers": {
    "trove": {
      "command": "npx",
      "args": ["tsx", "/path/to/trove/mcp/server.ts"],
      "env": { "TROVE_KEYCHAIN_ACCOUNT": "you@example.com" }
    }
  }
}
```

## Tests

`mcp/server.test.ts` runs the real MCP protocol over an in-memory transport against the e2e fake
backend (real sign-in flow, real GraphQL): tools listed, inbox read, a server search that imports
a hit and opens it, keep, send, and a refused send surfacing as a tool error.

## Remote connector (claude.ai, Claude Desktop, Claude mobile)

The same tools over HTTPS with OAuth 2.1, served by `amplify/functions/mcp-server` on a Lambda
Function URL (the address is `custom.mcpUrl` in `amplify_outputs.json`). In Claude: Settings →
Connectors → **Add custom connector** → URL `https://<function-url>/mcp`. Claude discovers
`/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`, registers
itself (`/register`, dynamic registration), and sends you to **`trove.jpc.io/connect/mcp`** — Trove's
own page, where you sign in as always (email, Apple, Google) and tap Approve. Claude trades the
code for tokens at `/token` (PKCE S256 required) and calls `/mcp` with a bearer token.

What a grant is: an `McpGrant` row (function-only, like `MailboxSecret`) holding the code and token
**hashes**, and the approving session's Cognito refresh token — the connector acts as you with it,
so every call is your account's own read or write. Codes live 10 minutes, access tokens a day,
refresh tokens 90 days and rotate. Codes are only sent to Claude's callbacks or loopback.

Local test of the whole flow: `amplify/functions/mcp/routes.test.ts` (fake backend, real HTTP).
