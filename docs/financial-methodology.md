# Financial methodology

Every result is an estimate built from synthetic listings. The code is in `src/lib/finance`. The same formulas appear in the app under Assumptions.

## Formulas

**Fix and flip**

| Figure | Formula |
|---|---|
| Gross spread | ARV − price − repairs |
| Buying costs | price × buying rate |
| Holding costs | months × (price × (tax rate + insurance rate) ÷ 12 + monthly upkeep) |
| Total invested | price + repairs + buying costs + holding costs |
| Selling costs | ARV × selling rate |
| Net profit | ARV − total invested − selling costs |
| ROI | net profit ÷ total invested |
| Break-even resale value | total invested ÷ (1 − selling rate) |
| Most you can pay for a target ROI | (ARV × (1 − selling rate) ÷ (1 + target) − repairs − months × upkeep) ÷ (1 + buying rate + months × (tax + insurance) ÷ 12) |

**Buy and hold**

| Figure | Formula |
|---|---|
| Scheduled rent | monthly rent × 12 |
| Effective rent | scheduled rent × (1 − vacancy) |
| Operating expenses | management (on effective rent) + property tax + insurance + maintenance (each on ARV) |
| NOI | effective rent − operating expenses |
| Total acquisition cost | price + repairs + buying costs |
| Gross rental yield | scheduled rent ÷ total acquisition cost |
| Yield on cost | NOI ÷ total acquisition cost |
| Most you can pay for a target yield | (NOI ÷ target − repairs) ÷ (1 + buying rate) |

Yield on cost is not a cap rate. A cap rate divides by market value, while this divides by what Maya spends. There is no cash-on-cash return because every purchase is modeled in cash.

## Worked example: P021, 754 Mesquite Dr, Dallas

Price $189,000, repairs $27,000, ARV $360,000, rent $3,840 a month. Dallas tax 1.45%. Texas insurance 1.53% × 1.25 = 1.9125%.

Flip:
- Buying: 189,000 × 2% = 3,780
- Holding: 6 × (189,000 × 3.3625% ÷ 12 + 400) = 6 × 929.59 = 5,577.56
- Total invested: 189,000 + 27,000 + 3,780 + 5,577.56 = 225,357.56
- Selling: 360,000 × 8% = 28,800
- Net profit: 360,000 − 225,357.56 − 28,800 = **105,842.44**
- ROI: 105,842.44 ÷ 225,357.56 = **47.0%**

Rental:
- Effective rent: 3,840 × 12 × 92% = 42,393.60
- Expenses: management 4,239.36 + tax 5,220 + insurance 6,885 + maintenance 3,600 = 19,944.36
- NOI: **22,449.24**
- Yield on cost: 22,449.24 ÷ (189,000 + 27,000 + 3,780) = **10.2%**

## Where each default comes from

Defaults were set one line at a time from sources, before looking at the total. All can be changed in the app.

| Input | Default | Basis |
|---|---|---|
| Buying costs | 2% of price | Middle of the 1% to 3% [Redfin gives for cash buyers](https://www.redfin.com/blog/are-there-closing-costs-if-you-pay-cash-for-a-house/) |
| Months held | 6 | [ATTOM's average was 151 days in Q3 2026](https://www.attomdata.com/news/market-trends/flipping/q3-2026-home-flipping-report/), rounded up for delay |
| Upkeep while empty | $400 a month | [J.D. Power's $409 average for electricity, gas and water](https://www.jdpower.com/business/news/quarterly-share-of-wallet-tracker-u-s-utilities-october-2026/) in an occupied home (†) |
| Selling costs | 8% of ARV | 6% commission, the top of the 5% to 6% in [Homes.com](https://www.homes.com/learn/how-much-does-it-cost-to-sell-a-home/) (†), plus 2% closing costs, the middle of [Redfin's 1% to 3%](https://www.redfin.com/blog/closing-costs-for-sellers) |
| Vacancy | 8% of rent | [Census rental vacancy of 7.3% in Q2 2026](https://www.census.gov/housing/hvs/files/qtr226/Q226press.pdf) plus 0.7% bad debt from [Invitation Homes' 2025 results](https://s28.q4cdn.com/264003623/files/doc_earnings/2025/q4/earnings-result/Q4-2025-Press_Release.pdf) |
| Management | 10% of collected rent | [iPropertyManagement: most charge around 10%](https://ipropertymanagement.com/research/property-management-fees) |
| Maintenance and replacements | 1% of ARV | Low end of [Fannie Mae's 1% to 4%](https://yourhome.fanniemae.com/own/how-build-your-maintenance-and-repair-budget) (†), because the home has just been renovated |
| Property tax | 0.89% to 1.54% by city | [Tax Foundation 2024 county rates](https://taxfoundation.org/data/all/state/property-taxes-by-state-county/): Fulton, Dallas, Tarrant, Harris, Marion, Jackson and Shelby counties |
| Insurance | 0.77% to 1.53% by state | [Insurance.com average premiums for $300,000 of dwelling cover](https://www.insurance.com/home-and-renters-insurance/home-insurance-basics/average-homeowners-insurance-rates-by-state.aspx), divided by $300,000 |
| Investor policy uplift | 25% | [Policygenius, citing the Insurance Information Institute](https://www.policygenius.com/homeowners-insurance/homeowners-insurance-vs-landlord-insurance) |
| Target ROI 20%, target yield 7% | | Starting preferences, not market facts |

(†) These sites refuse automated reading, so the figure was taken from a search engine's excerpt and not from the page itself.

**Check against the industry.** With these inputs, expenses for the median listing are 49.6% of collected rent. Two outside comparisons:
- A common rule of thumb is 45% to 50%.
- Invitation Homes' 2025 filing gives about 45%: same-store core operating expenses were 31.8% of revenue, company-wide property management adds about 6%, and recurring capital spending about 7%. This is our calculation from its tables.

Nothing was tuned to match either one.

## Choices a reader might question

- **Tax, insurance and upkeep use different bases.** During a flip they follow the purchase price, because that is what the owner has bought. For a rental they follow ARV, because the house is then renovated.
- **Lowering ARV does not improve a rental.** A lower resale value would otherwise cut the modeled bills and raise the yield. The ARV scenario therefore applies to flips only.
- **Flat rates were rejected.** With one expense percentage, NOI yield is always the same multiple of gross yield, so no assumption could ever change the rental ranking.

## Known weaknesses

- County tax rates are what owner-occupiers pay. Investors cannot claim homestead exemptions, so real bills are often higher, especially in Texas.
- Insurance priced as a share of ARV overstates cover where land is a large part of the value.
- Flips are modeled without a loan. A hard-money loan would cut profit noticeably.
- Yield covers a full year after renovation and ignores rent lost during the work.
- Income tax and capital gains tax are excluded.
- Each city uses one county's tax rate, though some cities, such as Kansas City, spread over several counties.

## How the math is checked

1. Hand-worked values for P021 are unit tests, written before the code.
2. Reverse tests: buying at the "most you can pay" price must return exactly the target, for all 30 listings.
3. `npm run verify:finance` recomputes 7,696 results from the CSV in Python with exact fractions and compares them, for both strategies, at baseline and under stress. CI runs it on every push.

The Python check was also written with AI, so it guards against coding slips more than against a shared misunderstanding. The hand calculation above is the check on the formulas themselves.
