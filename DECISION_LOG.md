# Decision Log

## The user and the problem, in my own words

Maya buys houses to flip or rent. She has 10 minutes to cut 40 listings to 3. Success means she knows where to look within 30 seconds, and trusts the answer because she can trace it.

## Five decisions I made

1. **Decision (product):** Rank flips by ROI, with net profit beside it and available as the ranking.
   **Options:** ROI, net profit, or a composite score.
   **Why:** ROI measures how efficiently money is used and compares houses at different prices. Some investors care more about total dollars, so they can switch. A composite score hides its weights.

2. **Decision (product):** Flag suspicious data and leave the rank alone.
   **Options:** Drop odd listings, lower their rank, or flag them.
   **Why:** An odd listing can still be a good deal. The top flip is "New" after 87 days, and all three top flips assume resale at 1.75 times the price or more. Maya should see that and judge.

3. **Decision (domain):** Itemize rental expenses with local tax and insurance.
   **Options:** A flat 40% to 50% of rent, or separate lines.
   **Why:** A flat rate gives the same order as gross yield whatever Maya assumes. I also asked that rates come from sources and not be tuned to reach a percentage.

4. **Decision (technical):** Run the same pure functions in the browser and on the server, and store only inputs.
   **Options:** Calculate in SQL, calculate through an API, or share functions.
   **Why:** Sliders re-rank at once, stored results cannot go stale, and the math is easy to test.

5. **Decision (hosting):** Vercel with Neon Postgres, and an anonymous cookie in place of accounts.
   **Options:** SQLite on a small server, browser storage, or hosted Postgres.
   **Why:** Browser storage would not count as real persistence. Postgres survives redeploys, and evaluators need no login.

## Assumptions

- **Maya pays cash.** If she borrows, flip profit falls and she would need cash-on-cash return.
- **The asking price is the purchase price.** "Most you can pay" shows her room to negotiate.
- **ARV, repairs and rent are the listing's estimates.** They matter most, so the stress tests change them.
- **Her targets are 20% ROI and 7% yield.** These are starting preferences she can edit.

## What I cut

Accounts, alerts, maps, photos, a listing editor and AI-written summaries. None helps her choose 3 in 10 minutes. AI summaries would also add text she has to check against the numbers already on screen.

## What broke

- **Saves could be lost.** Saves went out one at a time, so leaving the page quickly could drop some. A screenshot showed 2 saved instead of 3. Now only the first save makes others wait.
- **Tests were weaker than they looked.** A separate AI review broke the code 15 ways, and the unit tests caught 1. It also found filters carrying over between strategies and losses marked "best". I fixed these and added tests. They caught 19 of a second set of 20 breaks, and one more test caught the last.
- **The local database stopped** during testing. That led to a check that the error page recovers.
- **The first deploy worked.** I checked it signed out, looked at the logs, and confirmed a shortlist survived a redeploy.

## Hosting and cost

Vercel and Neon's free plan, both in the eastern US. Extra cost is $0 a month, inside a Vercel team I already pay for.

With 1,000 users tomorrow, the database's free compute allowance (100 compute-hours a month) would likely run out first, because every page view reads the listings. Caching them is the first fix. New sessions are limited per address, but each server counts alone, so real traffic needs a firewall rule.

## If I had one more week

1. **Import a listing file, with data checks on entry.** Maya's listings arrive weekly, and today they need a developer.
2. **Loan terms and cash-on-cash return.** Many flippers borrow, and it changes which deals work.
3. **Nearby sales to test ARV.** It is the input that moves returns most. It comes third because it needs a paid data source.
