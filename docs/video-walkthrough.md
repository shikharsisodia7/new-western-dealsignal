# Video walkthrough

A 3:39 recording of the live app at 1920 by 1080. Claude Code drafted the script and recorded the screen with Playwright. The [AI log](../AI_LOG.md) lists every AI tool used.

| Time | Topic | On screen |
|---|---|---|
| 0:00 | Maya and her problem | Discover deals |
| 0:15 | The spread trap, then the top three | Map of every deal, then the best deal |
| 0:48 | ROI or net profit | Rank by switch |
| 1:04 | Flip or hold | Strategy switch |
| 1:19 | Every deal against the target, then search | Map, then all listings |
| 1:34 | One property's math | 754 Mesquite Dr |
| 1:49 | What if the estimates are wrong? | After-repair value at −10%, then the grid |
| 2:05 | Save, refresh, still there | Shortlist |
| 2:21 | Trade-offs, and one feature cut | Comparison |
| 2:39 | Where the AI was wrong | AI log, Assumptions |
| 3:08 | Architecture and tests | Architecture notes, GitHub Actions |
| 3:25 | What is next | Discover deals |

The recording is not in this repository. The link goes in the README and [submission notes](../SUBMISSION.md) once it is uploaded.

## If they ask follow-up questions

- **Why isn't yield on cost a cap rate?** A cap rate divides by market value. This divides by what Maya spends.
- **Why does the ranking barely move under stress?** Most cost rates are similar across listings, so a shock hits them all. The order is steady partly because of how the model works, not because the deals are safe.
- **What would you distrust?** The ARV. The top deals rank high partly because their resale estimates are the most optimistic, which is why they carry warnings.
- **How is one visitor kept out of another's shortlist?** The server finds the session from a hashed cookie, and every query is limited to that session.
