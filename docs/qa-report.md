# QA report

Results from 29 December 2026. The unit, finance and integration checks were run again during the final audit, with the same results.

| Check | Local | CI | Live site |
|---|---|---|---|
| Types, lint, formatting | Pass | Pass | |
| Unit tests | 133 passed | Pass | |
| Independent finance check | 7,696 checks, 0 mismatches | Pass | |
| Integration tests | 21 passed | Pass | Not run: they refuse a hosted database |
| Chromium, desktop and phone | 45 passed, 3 skipped | Pass | 45 passed, 3 skipped |
| Firefox, desktop | 24 passed | | 24 passed |
| WebKit (Safari's engine), desktop and iPhone size | Needs HTTPS | | 45 passed, 3 skipped |

The skipped tests cover keyboard use, column sorting and the sidebar, which apply to desktop only.

These results are for the redesigned interface. Every calculated value was byte-identical before and after it.

Early runs against the live site also had a few page-load timeouts, at most four in one run. The same tests passed when repeated, and the final full run had none.

## Checked by hand or script

| Check | Result |
|---|---|
| Saved two listings, deployed a new version, reloaded | Both still saved. A different visitor saw an empty shortlist |
| Signed-out access to every page | 200, no login wall |
| Unknown listing address | 404 |
| Save request from another site | 403 |
| Database stopped while the app ran | Clear error page with no technical details. "Try again" worked once it was back |
| Secrets in Git history (gitleaks) | None found |
| Error logs on the live site | None in the 30 minutes checked |
| Screenshots at 1280, 820 and 375 pixels | No sideways scrolling, browser errors or failed requests |
| 20 deliberate code breaks | All caught by unit tests, after one test was added |

Accessibility was scanned with axe against WCAG 2.2 AA on every screen, with no violations.

## Not covered

- Screen readers used by a person. Automated scans find only some problems.
- The Safari app itself. WebKit in Playwright is the same engine, not the same browser.
- Load testing.
- A real phone.
