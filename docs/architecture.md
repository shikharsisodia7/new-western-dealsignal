# Architecture

```
Browser
  React screens  ──  DealProvider (settings, filters, shortlist)
       │                    │
       │                    └─ src/lib/finance (same code on browser and server)
       ▼
Next.js on Vercel (region iad1)
  (app)/layout.tsx              reads listings, settings and shortlist
  /api/shortlist/[id]           PUT, DELETE
  /api/settings                 PUT
       │
       ▼
Neon Postgres (us-east-1)
  properties · sessions · shortlist_items
```

## Layers

| Folder | Job | Knows about |
|---|---|---|
| `src/lib/finance` | Returns, ranking, explanations, impact of each assumption | Only plain types and number formatting |
| `src/lib` | Data checks, filters, formatting, settings, sessions | Finance types |
| `src/db` | Schema and every query | Postgres |
| `src/app/api` | Validates a write and calls one query | `src/lib`, `src/db` |
| `src/components` | Screens | Everything above except `src/db` |

## Why it works this way

- **Ranking runs in the browser.** Moving a slider re-ranks 30 listings without a request. The server renders the first page with the same functions, so the two cannot disagree.
- **Only inputs are stored.** The database holds listings, settings and saved IDs. Returns are always computed, so a changed assumption cannot leave stale numbers behind.
- **Sessions start on the first save.** Page views and bots create no rows. The cookie holds 256 random bits, scripts cannot read it, and the database stores only its SHA-256 hash.
- **Writes wait for the session.** A new visitor's first save creates the session, and later saves wait for it, so quick clicks land in one shortlist.

## Tables

- `properties`: source values unchanged. Numbers may be null, because a listing with a gap should be shown and flagged rather than dropped.
- `sessions`: hashed token and settings as JSON, validated when written and when read.
- `shortlist_items`: primary key on session and property, so a double save cannot create two rows.

## Security

| Risk | Defense |
|---|---|
| Reading or changing another visitor's shortlist | Every query is scoped to the session found from the hashed cookie. No session ID is ever accepted from the client |
| Cross-site writes | `SameSite=Lax` cookie, plus an Origin check on each write |
| Session fixation | Unknown cookie values are replaced, never adopted |
| Bad input | Zod schemas with ranges, a size limit, and database constraints |
| SQL injection | Drizzle binds every value as a parameter |
| Leaked secrets | Database code is marked `server-only`. Config errors name the variable, never its value |
| Script injection | React escaping and a Content Security Policy. The policy still allows inline scripts, which Next.js needs without per-request nonces |

**Session limit:** one address can start 100 sessions in 10 minutes, then gets a 429. The count is kept in server memory and the address is never stored. Each server instance counts alone, so this slows a script and does not stop a determined one. Vercel's firewall can add a shared limit before real use, but it is billed by usage on this plan.
