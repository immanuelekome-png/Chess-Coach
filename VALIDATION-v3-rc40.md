# Chess Coach rc.40 validation

Recorded at handover (24 December 2026) against commit c0cef1d, with Node 24.22.1 and Playwright 1.66.1 on Windows 11. Codex's own logs from building rc.40 are not repeated here.

## Automated

- `npm run test:regression`: 418 dependency-free checks passed in 33 isolated suites.
- `npm test`: 51 browser checks passed. Phone-width touch and desktop mouse runs of the main suite passed 18 checks each, the two-profile study workflow passed 5 and Personal coach passed 10.
- `npm run test:webkit`: 28 checks passed. These are the main suite with the iPhone 14 WebKit profile (18) and Personal coach in WebKit (10).
- Every Personal coach browser check uses invented players and games. `api.chess.com` is stubbed, other outside requests are aborted and service workers are blocked.

## Actual browser interaction

Chromium at 1440×900 and at 390×844 with phone touch emulation, using three synthetic rapid games served through a stubbed Chess.com API (one game with no moves):

- Connect stored 3 games. Analyze ran real Stockfish depth-8 scans to "2 / 2 games with moves", and the button then stayed disabled.
- Today's practice offered "Practice · Synthetic-Alpha · move 2" for the missed mate.
- "What should I work on?" named the missed mate, flagged that only 2 games were scanned, and offered Practice and Review actions.
- The dialog measured 800×828 on desktop and 352×776 on the phone, with no horizontal page overflow and no page errors. Screenshots show charcoal surfaces with violet accents.

## Found during validation

After every game with moves was analyzed, Today's practice still said "Run analysis to build drills from your games" when the mode included a game with no moves. The browser suite did not assert that text. This is fixed and asserted in rc.41.

## Limits

WebKit with an iPhone profile is not physical iPhone Safari. Not verified: a real Chess.com account and network (CORS, 429 rate limits, very large archives), IndexedDB eviction and worker suspension on iOS, coach-file download and file picking on a physical phone, the twice-daily automatic refresh over real time, two open tabs during a scan, and the Windows launcher at 127.0.0.1:17893. That launcher is not in the repository and was not found on the handover machine.
