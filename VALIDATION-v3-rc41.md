# Chess Coach rc.41 validation

Recorded 24 December 2026 on Windows 11 with Node 24.22.1 and Playwright 1.66.1.

## Automated

- `npm run test:regression`: 436 dependency-free checks passed in 34 isolated suites. That is rc.40's 418, plus 16 new Personal coach checks and 2 new rook coaching checks.
- The Personal coach suite runs personal.js in the shared Node fixture with a small IndexedDB stand-in and invented games. It covers game validation, coach-file import through the real sync path, clock parsing and Ask my coach answers. Six deliberate bugs were introduced into personal.js one at a time, and each made the suite fail: the clock threshold, the variant check, the account mismatch, the opening sample floor, the removed-position filter and the early Connect message.
- `npm test`: 51 browser checks passed. Phone touch and desktop mouse passed 18 each, the study workflow 5 and Personal coach 10. Personal coach now also asserts that Today's practice says "No new drills due" when only a game with no moves is unscanned. That assertion failed on rc.40 before the fix.
- `npm run test:webkit`: 28 checks passed (iPhone 14 WebKit profile 18, Personal coach 10).

## Actual browser interaction

Chromium at 1440×900 and 390×844 with phone touch emulation and three synthetic games. The version badge read v3.0.0-rc.41. Connect, depth-8 analysis, Today's practice and "What should I work on?" behaved as in the rc.40 record, with no page errors and no horizontal overflow.

## Not verified

- The seventh-rank rook text was checked through positionPlan in the Node fixture, not by reaching such a position in a live game in the browser.
- Physical iPhone Safari and installed-PWA behaviour.
- A real Chess.com account and network: CORS, rate limits and very large archives.
- iOS storage eviction and worker suspension.
- Coach-file download and file picking on a phone.
- Two tabs during a scan.
- The Windows launcher at 127.0.0.1:17893, which is not in the repository and was not found on this machine.
