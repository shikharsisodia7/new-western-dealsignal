# DealSignal: design and plan

Written 29 Dec 2026, before the application code. Approved by Shikhar with two changes: ROI is the default flip ranking but net profit must be prominent and sortable, and expense assumptions must come from sources rather than being tuned to a target percentage.

## Goal
Maya gets about 40 listings a week and has 10 minutes to choose 3. She flips some houses and rents others. Success: within 30 seconds she knows where to look first, and she can trace every number to an input.

## What the data says
- 30 listings, CSV and JSON identical, no nulls. 5 are Pending, leaving 25 available.
- Gross spread is misleading: 28 of 30 are positive, but a good share lose money after buying, holding and selling costs.
- Oddities that pass type checks: P023 is "New" after 87 days; P029 has 4 beds and 3 baths in 872 sqft and an ARV of $409/sqft.
- A flat expense percentage makes NOI yield a constant multiple of gross yield, so the rental ranking could never respond to assumptions. Expenses must be itemized.

## Approaches considered for ranking
1. Composite 0-100 score. Rejected: the weights are arbitrary and hide the reason.
2. One visible return metric per strategy. **Chosen.** Flip ROI, or NOI yield on cost. Ties: higher dollars, then ID.
3. Dollars only. Offered as a toggle; as a default it favors expensive houses.

## Screens
1. **Deals** `/`: strategy switch, top 3, scenario controls, filterable ranked list.
2. **Property** `/property/[id]`: verdict, where the money goes, formula trace, stress table, data checks.
3. **Shortlist** `/shortlist`: saved listings, compare up to 3.
4. **Assumptions** `/assumptions`: every input editable, with its source, its measured effect, and the formulas.

## Architecture
Next.js App Router. Pure finance functions in `src/lib/finance` run identically on server and client. Postgres stores listings, anonymous sessions (hashed token), settings and shortlists. Four small route handlers do the writes.

## Requirements traceability
| Requirement (official floor) | Where it is met | How it is proven |
|---|---|---|
| Deployed URL, no login wall | Vercel production | e2e suite run against production |
| Core flow end to end | Deals > Property > Save > Compare | `tests/e2e/flow.spec.ts` |
| Persistence across refresh and redeploy | Postgres `shortlist_items` | e2e refresh test; manual redeploy check |
| Usable mobile layout | Card list below 768px | e2e mobile project, screenshots |
| Tests for core logic | `src/lib/finance` | unit tests and an independent Python recomputation |
| README, AI log, decision log, transcript | repo root and `docs/` | final checklist in `SUBMISSION.md` |
| 3 to 5 minute video | `docs/video-walkthrough.md` | recorded by Shikhar |

## Risks to pin with tests
1. A missing or zero input must show "unavailable", never $0 or Infinity.
2. Corrupt stored settings must fall back to defaults, not crash the page.
3. Two quick saves from a brand-new visitor must land in one session.
4. One visitor must never read or change another's shortlist.
5. An ARV shock must not make rental yields look better by lowering value-based expenses.

## Order of work
1. Finance functions, test first, plus independent check.
2. Schema, migration, idempotent seed, sessions, API, integration tests.
3. Screens. 4. End-to-end, accessibility, security review.
5. Repo, CI, Neon, Vercel, production checks. 6. Documents, video script, final review.
