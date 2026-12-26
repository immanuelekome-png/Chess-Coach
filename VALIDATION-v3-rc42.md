# Validation: 3.0.0-rc.42 (coach voice)

Recorded only what was run on 2026-12-26 on Windows 11 (Chromium and WebKit via Playwright 1.66.1).

## Verified

- `npm run test:regression`: 454 checks in 35 suites passed, including 14 coach voice regressions (hash, queue, switch, blocked and stale playback, slow and missing manifest, storage failure, replay, reactions, first-tap unlock retry, clip coverage) and 4 service-worker voice cache regressions (cache across releases, byte ranges offline, suffix and cased ranges, HTML error pages never cached).
- `npm test`: 53 browser checks passed (phone 18, desktop 18, study 5, Personal coach 10, voice 2).
- `npm run test:webkit`: 30 checks passed (18 + 10 + voice 2). One earlier run timed out once in the voice check while opening the first lesson; it passed on two separate reruns and a full rerun.
- `node tools/voice/collect-lines.cjs`: 404 lines collected from every Academy lesson except Mixed practice, including the explanation steps of fixed-position lessons (Pins, study positions); every puzzle note and study heading present.
- `tools/voice/record.py --self-test` passed: Python ids match all 404 browser ids; notation-to-words examples.
- All 404 clips recorded (about 20 MB, mono 64 kbps MP3) and listed in `voice/manifest.json`.
- Manual Chromium check at 390×844 and 1440×900 with real clips: the Knight fork instruction clip (3.7 s) loads and decodes; the Replay coach button sits under the lesson text in the existing style; no page errors, no failed requests, no horizontal overflow.
- Version 3.0.0-rc.42 in index.html, sw.js (BUILD and CACHE chess-coach-v300-rc42), package.json and build.json.

- Codex reviewed the branch (review only). It found 4 important and 3 minor issues; all 7 are fixed, each with a test that failed first: a stale play() rejection cancelling newer lines, study-step explanations never recorded, narration lost when the manifest loads late, HTML 200 pages cached as audio, suffix/cased byte ranges, voice continuing after leaving Academy, and switching off failing when storage throws. The silent unlock now retries on later taps until one works. Codex's sandbox could not launch browsers, so the browser suites above were run outside it.

## Not verified

- Listening to all 404 clips. The user approved the voice from samples; individual clips may mispronounce a name or notation.
- Sound on a physical iPhone: whether the first-tap silent unlock lets later game reactions play, volume, playback with the silent switch on, background/lock behaviour.
- Offline replay of a clip on a real device after the service worker cached it (covered only by the worker regression).
- Live-coach and game-result reactions in a real game (covered by code review and the reaction regression, not an end-to-end browser run).

## Still to test on the iPhone

1. Update to rc.42 and confirm saved games and progress are intact.
2. Open an Academy lesson: the coach speaks after your tap; Replay coach repeats it; a wrong and a right move each get a spoken reaction.
3. Settings → Sound → Coach voice off: speech stops at once and stays off after reopening the app.
4. Play a game with assistance on: hear reactions to a mistake or blunder and at the end of the game.
5. Hear a lesson once, go offline (airplane mode), reopen it: it should still speak.
