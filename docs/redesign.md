# Interface redesign

Done on 29 December 2026, after the first version was live and tested. No calculation changed: every figure for all 30 listings is byte-identical before and after.

It took two attempts. The first changed colors, fonts and spacing but kept the old page structure. Shikhar rejected it because it still looked like the original. The second, described here, rebuilt each page around one main answer.

## The problem

- **Green meant nothing.** 17 of 25 available returns were green because any gain was green. Maya could not see which deals passed.
- **The page was tall.** Each table row had a full-size Save button and three lines of text.
- **Costs were hard to picture.** One bar showed the split, and a separate table showed the numbers.
- **The comparison listed facts without a conclusion.**

## Research

Claude opened five public Mobbin pages in an automated browser and read the preview screens. It used no account, so it saw single screens and not full flows. No designs or images were copied.

| Product | What it does well | What DealSignal does with it |
|---|---|---|
| Mercury | A bar under each cost line, and context under each headline number | Each cost steps down in a chart above the itemized table |
| Monarch | Only the returns that matter sit in a colored pill | Green marks returns that meet Maya's target, and nothing else |
| Linear, Vercel | Search and filters share one row | One filter row, with removable labels for active filters |
| Zillow | Address first, details underneath | The Property column |
| Origin | A quiet sidebar with a clear current page | A collapsible sidebar, and bottom tabs on phones |
| Fey | Small bars for scanning a list | Bars in the comparison table |

## Before and after

![Deals page, before on the left and after on the right](images/before-after-deals.png)

![Property page, before on the left and after on the right](images/before-after-property.png)

## Decisions

- **One deal leads.** The best deal gets a large dark panel with its return and cost chart. Second and third sit beside it. Three equal cards gave Maya no place to start. Its warnings and buttons sit directly under the return, so on a phone they fit on the first screen. Phones leave out the chart.
- **A map shows the whole week.** Each deal is a dot, placed by cash needed and return, with a line at Maya's target. A note beside it counts the listings whose spread hides a loss.
- **The property page answers "how much can I pay?"** A ruler shows the asking price against the most she can pay for her target.
- **Uncertainty is a grid.** It shows 30 mixes of higher repairs and lower value at once. Clicking a square re-ranks every listing. Sliders remain for values in between.
- **Saved deals go head to head.** Each card names what that deal is best at. A loss never wins.
- **Assumptions show their effect.** The top three stay in view and update as a number changes.
- **Warnings stay next to returns.** The best deals carry the most suspicious data, so the warnings are never behind a click.
- **The page stays still.** Filtering used to shorten the list and make the page jump. A browser test now covers this.

## Left out

Property photos and street maps. The data has no photos or coordinates, and neither helps Maya choose.
