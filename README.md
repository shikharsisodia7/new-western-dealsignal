# DealSignal

DealSignal helps a real estate investor pick the 3 listings worth a closer look from the 40 she gets each week, and shows the math behind every number.

**Live URL:** https://new-western-dealsignal.vercel.app (no login)
**Track:** 1, Investor Marketplace
**Video walkthrough:** _link pending_

![Ranked deals with the top three first](docs/images/deals.png)

## The problem

Maya flips some houses and rents others. She has 10 minutes to choose 3 from about 40 listings, and her spreadsheet buries the numbers that matter.

The obvious shortcut misleads her. 28 of the 30 sample listings show a positive spread between resale value and price plus repairs. Six of those lose money once buying, holding and selling costs are counted.

## What I built

Try it in this order:

1. **Discover deals.** The best three listings come first, with ROI, net profit, and warnings about data that looks wrong. Switch between **Fix and flip** and **Buy and hold**: the measures and the order both change.
2. **What if.** Press **Both** to raise repairs 20% and cut resale value 10%. Every listing is recalculated and ranked again.
3. **See the math.** One page per property: a verdict, the most Maya can pay, every cost with its formula, and a stress test.
4. **Save** two or three, then open **Shortlist** to compare them side by side. It is still there after a refresh.
5. **Assumptions.** Change any rate. Each one shows its source and how much it moves returns.

| Property | Comparison | Phone |
|---|---|---|
| ![Property analysis](docs/images/property.png) | ![Side by side comparison](docs/images/compare.png) | ![Phone layout](docs/images/mobile.png) |

## Key decisions

Full reasoning is in the [decision log](DECISION_LOG.md), and the interface choices are in the [redesign notes](docs/redesign.md). The top three:

1. **Rank by one visible return, not a composite score.** Flips use ROI and rentals use yield on cost. Net profit sits beside ROI and can be used to rank instead.
2. **Flag suspicious data, never hide it.** The top flip is marked "New" after 87 days. Maya sees the warning and decides.
3. **Build costs line by line from sources.** A flat expense percentage makes every rental rank the same way no matter what she assumes.

## How the numbers work

| Strategy | Ranked by | Formula |
|---|---|---|
| Fix and flip | ROI | (ARV − total invested − selling costs) ÷ total invested |
| Buy and hold | Yield on cost | (effective rent − operating expenses) ÷ total acquisition cost |

ARV is the estimated value after repairs. Defaults include 2% to buy, 6 months to hold, 8% to sell, 8% vacancy, 10% management and local tax and insurance rates. [Financial methodology](docs/financial-methodology.md) has every formula, source, a worked example and the known weaknesses.

## Architecture

- **App:** Next.js 16, React 19, strict TypeScript, Tailwind CSS
- **Database:** Neon Postgres through Drizzle ORM. It stores listings, shortlists and settings
- **Hosting:** Vercel, deployed on every push to `main`
- **Sessions:** an anonymous cookie, created on the first save. Only its hash is stored

Return calculations are pure functions that run the same way in the browser and on the server. [Architecture](docs/architecture.md) has the diagram and security notes.

**Hosting cost at this scale:** $0 extra a month. The database is on Neon's free plan. The app runs in a Vercel team I already pay for, and would fit Vercel's free plan for personal use.

## Running locally

You need Node 22 or newer, and Docker.

```bash
git clone https://github.com/shikharsisodia7/new-western-dealsignal.git
cd new-western-dealsignal
npm install
cp .env.example .env.local
docker compose up -d --wait
npm run db:setup
npm run dev
```

Open http://localhost:3000.

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection. The example value matches the Docker database |
| `DATABASE_URL_UNPOOLED` | No | Direct connection for migrations on hosted Postgres |

`npm run db:setup` applies migrations and loads the 30 synthetic listings. It is safe to run again.

## Tests

| Command | Covers |
|---|---|
| `npm test` | Return formulas, ranking, ties, filters, data checks, bad input (133 tests) |
| `npm run verify:finance` | Recomputes results in Python with exact fractions (7,696 checks, needs Python 3) |
| `npm run test:integration` | API and database: persistence, visitor isolation, rejected requests, session limit (21 tests) |
| `npm run test:e2e` | Core flow, accessibility and layout in desktop and phone browsers (45 tests) |

`E2E_ALL_BROWSERS=1` adds Firefox and Safari's engine. Safari needs HTTPS, so point it at a deployed site with `E2E_BASE_URL`.

Before the browser tests, run `npx playwright install chromium` once and `npm run build`. The [QA report](docs/qa-report.md) has results and what is not covered.

## AI usage

Claude Code wrote the code and documents under my direction. See the [AI log](AI_LOG.md), the [interaction history](docs/ai-transcript.md) and the [research and review agents' history](docs/ai-transcript-agents.md).

## Known limitations

- Flips are modeled as cash purchases. A loan would lower profit.
- County tax rates are for owner-occupiers. Investors often pay more.
- Rental yield leaves out rent lost and holding costs paid during the renovation.
- A shortlist belongs to one browser. Clearing cookies loses it.
- The limit on new sessions (100 per address in 10 minutes) is counted per server instance, so it slows a script but does not stop a determined attacker.
- There is no screen for adding listings. New ones go through the seed file, and a new city needs a tax rate in the code.
