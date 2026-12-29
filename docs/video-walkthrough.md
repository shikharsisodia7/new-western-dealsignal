# Video walkthrough

Aim for 4 minutes. The limit is 3 to 5. Say it in your own words: the lines below are prompts, not a script to read.

## Before recording

1. Open https://new-western-dealsignal.vercel.app in a private window, so the shortlist is empty.
2. Set the window to about 1280 pixels wide and zoom to 110%.
3. Close other tabs and turn off notifications.
4. Record the screen and your microphone with Loom, or QuickTime and then an unlisted YouTube upload.

## 1. The user and the problem (0:00 to 0:30)

**Show:** the Deals page.

- Maya gets about 40 listings a week and has 10 minutes to pick 3.
- She flips some and rents others, and those need different math.
- The trap: 28 of these 30 listings look profitable on a simple spread. Six of them lose money after real costs.

## 2. The core flow (0:30 to 2:15)

1. Point at the top three. "1238 Ash Dr returns more per dollar: 50.7% ROI. 754 Mesquite Dr makes more in total: $105,842."
2. Click **Net profit** beside Rank by. Mesquite moves to first. Click **ROI** to go back.
3. Click **Buy and hold**. The measures and the order change. Click **Fix and flip**.
4. Under What if, click **Both**. "Repairs up 20%, resale value down 10%. The same three still lead." Click **Baseline**.
5. On 754 Mesquite Dr, click **See the math**. Show the verdict, **Verify before you act**, and one cost line with its formula.
6. Click **Save**, go back, and save 1238 Ash Dr.
7. Refresh the page, then open **Shortlist**. "Still there, because it is in Postgres." Point at the comparison.

## 3. A decision and a cut (2:15 to 2:55)

- **Decision:** one visible return and not a composite score. Give your own reason for choosing ROI.
- **Cut:** AI-written deal summaries. They would add text Maya has to check, when the numbers are already on screen.

## 4. Where the AI was wrong (2:55 to 3:35)

- Every unit test passed, but a separate AI review broke the code 15 ways and the tests caught only 1.
- Example: the holding period could be stuck at 6 months, because the tests only used the default.
- The fix: hand-worked cases with every input changed. They caught 19 of 20 new breaks, and one more test caught the last.

**Show:** the Assumptions page. Change Months held to 9, press Enter, then click **Restore defaults**.

## 5. What is next (3:35 to 4:00)

- First, importing a weekly listing file, because Maya's listings arrive every week.
- Then loan terms, then nearby sales to test resale values.

## After recording

1. Watch it once. Check the sound and that it runs 3 to 5 minutes.
2. Loom: set the link so anyone with it can view. YouTube: choose Unlisted.
3. Open the link in a private window to confirm it plays.
4. Put it in `README.md` and `SUBMISSION.md`.

## If they ask follow-up questions

- **Why isn't yield on cost a cap rate?** A cap rate divides by market value. This divides by what Maya spends.
- **Why does the ranking barely move under stress?** Most cost rates are similar across listings, so a shock hits them all. The order is steady partly because of how the model works, not because the deals are safe.
- **What would you distrust?** The ARV. The top deals rank high partly because their resale estimates are the most optimistic, which is why they carry warnings.
- **How is one visitor kept out of another's shortlist?** The server finds the session from a hashed cookie, and every query is limited to that session.
