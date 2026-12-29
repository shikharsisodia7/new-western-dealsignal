# Interface redesign

Done on 29 December 2026, after the first version was live and tested. No calculation changed: every figure for all 30 listings is byte-identical before and after.

## The problem

- **Green meant nothing.** 17 of 25 available returns were green because any gain was green. Maya could not see which deals passed.
- **The page was tall.** Each table row had a full-size Save button and three lines of text.
- **Costs were hard to picture.** One bar showed the split, and a separate table showed the numbers.
- **The comparison listed facts without a conclusion.**

## Research

Claude opened five public Mobbin pages in an automated browser and read the preview screens. It used no account, so it saw single screens and not full flows. No designs or images were copied.

| Product | What it does well | What DealSignal does with it |
|---|---|---|
| Mercury | A bar under each cost line, and context under each headline number | The cost table is also a waterfall chart |
| Monarch | Only the returns that matter sit in a colored pill | Green marks returns that meet Maya's target, and nothing else |
| Linear, Vercel | Search and filters share one row | One filter row, with removable labels for active filters |
| Zillow | Address first, details underneath | The Property column |
| Origin | A quiet sidebar with a clear current page | A collapsible sidebar, and bottom tabs on phones |
| Fey | Small bars for scanning a list | Bars in the comparison table |

## Before and after

![Deals page, before on the left and after on the right](images/before-after-deals.png)

![Property page, before on the left and after on the right](images/before-after-property.png)

## Decisions

- **The top three share one surface.** Three separate cards read as three separate things. One panel invites comparison, including on tablets.
- **Warnings stay next to returns.** The best deals carry the most suspicious data, so the warnings are never behind a click.
- **Trade-offs are named.** The comparison says which deal is best per dollar, in total, and if the sale goes badly. A loss never wins.
- **Headings sort the table.** This replaced a separate Sort menu on larger screens.

## Left out

Property photos, maps and decorative charts. The data has no photos, and none of these help Maya choose.
