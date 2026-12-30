# AI Log

## Tools I used

- **ChatGPT:** helped prepare my first detailed prompt.
- **Claude Code (Opus 5.6):** research, planning, code, tests, deployment and first drafts of these documents. It also ran separate agents to read sources and to review the finished code without seeing the earlier reasoning.
- **ElevenLabs:** generated the narration in the walkthrough video, using a clone of my own voice that I authorized. Claude drafted the script.

## Three prompts that mattered

1. **The opening brief.** I set the user, both strategies, the formulas to keep apart, and a rule to verify everything. Claude read the challenge and tested ranking ideas on the data before proposing a design for my approval.
2. **"Validate financial assumptions against credible sources rather than adjusting expenses simply to reach a predetermined percentage."** Claude had offered to raise its expense rates because they looked low. This made it source each line, which led to county tax rates and state insurance costs.
3. **A review prompt Claude wrote for a separate agent.** It asked for a hostile review of the finance, logic, security and tests, with proof for each finding. It found the most serious problems below.

## Where the AI was wrong

- **Weak tests.** All 84 unit tests passed, but the reviewer broke the code 15 ways and they caught 1. Fixing the holding period at 6 months went unnoticed, because the tests only used the default. We added hand-worked cases with every input changed. They caught 19 of a second set of 20 breaks, and one more test caught the last.
- **Misleading results.** A 20% ROI filter became a 20% yield filter after switching strategy and hid every rental. A property showing "7.0%" was marked below a 7% target. The comparison marked the smaller of two losses as "best". The reviewer found all three.
- **Contradicting advice.** One rental said "Meets your 7% target" beside "Needs $1,488 off", because one line rounded the return and the other did not. A final independent review found it, and a browser test now covers it.
- **A risky test.** The integration tests delete all sessions. Pointed at the live database, they would have erased real shortlists. Claude noticed and made them refuse any database that is not local.
- **An unsupported number.** Claude first told me 8 listings had a positive spread but lost money. With sourced costs it is 6.
- **Color without meaning.** Claude's first interface colored every gain green, so 17 of 25 deals looked good. I asked for a redesign based on professional products on Mobbin. Now only the 9 deals that meet the target are green.
- **A redesign in name only.** Claude's first redesign changed colors and fonts but kept the old page structure, and I rejected it. Claude then rebuilt every page around one main answer. See the [redesign notes](docs/redesign.md).

## How I verified the work

- One property was worked out by hand before the code was written. See the [methodology](docs/financial-methodology.md).
- A Python script recomputes the results from the CSV with exact fractions: 7,696 checks, no mismatches. AI wrote it too, so it catches slips better than shared misunderstandings.
- 133 unit and 21 integration tests pass. On the live site, 114 browser tests pass across Chromium, Firefox and Safari's engine.
- Edge cases included missing and zero values, a database outage, a forged cookie and requests from another site.

## What I did without AI

> **Shikhar: confirm or rewrite this section before submitting. Only you know what is true here.**

The session record shows these decisions came in my messages:
- Ranking flips by ROI for capital efficiency, with net profit prominent and sortable
- Requiring sourced assumptions, all of them editable
- Flagging suspicious listings and keeping them in the list
- Asking for a full redesign, with the visual direction and the products to study
- Rejecting the first redesign and the first video

_Add: anything you checked by hand, wrote or tested yourself, and what you would not trust AI to do on a team._

## Full history

- Claude Code: [main session](docs/ai-transcript.md) and [research and review agents](docs/ai-transcript-agents.md), exported from the session logs. Removed private details are marked
- ElevenLabs: every request is in the main session, because Claude Code sent them
- ChatGPT: _share link pending_
