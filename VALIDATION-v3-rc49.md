# Chess Coach v3 rc.49 phone layout validation

## Findings and changes

1. In 09-academy-home.png, a horizontal topic strip, review material and long descriptions pushed lessons down. The 390 x 844 Chromium baseline with no due cards showed four topics and two complete lessons. The revised view shows six topics and seven complete lessons. The first unfinished lesson in the current topic is promoted visually unless a search is active. Completion marks remain. Summary and example text still match searches. The study queue and populated concept reminders retain priority. See index.html lines 117-132 and 528-539.
2. In 10-lesson-opening-principles-start.png and 12-lesson-opening-principles-after.png, stacked controls consumed space above the board. The reproduced start screen put the lesson actions below navigation. Replay and coordinates now share a wrapping row. Guided openings scroll into view with room for Close. See index.html lines 133-143, 647 and 2290-2293.
3. In 06-game-over.png the sheet and its analysis panel both said Game review. The phone sheet now supplies the heading and the analysis Close button sits beside Advanced analysis. See index.html lines 144-147 and 151.

## Checks

- Before editing the app, all three checks in tests/phone-layout-regressions.cjs and all three layout checks in tests/phone-layout-browser.cjs failed against rc.48. The latter used touch Chromium at 390 x 844.
- WebKit also caught the missing guided-opening scroll. A further Chromium assertion failed when Close was partly above the viewport. The final checks cover both edges, switching the recommendation after completion and matching a hidden summary.
- Passed node tests/run-regressions.cjs, npm.cmd test and npm.cmd run test:webkit. The browser suites include Chromium phone and desktop, phone WebKit, synthetic study transfer and queue reopening in Chromium, and automated voice playback checks. Logs are local in test-results/verified0.log, verified1.log and verified2.log respectively.
- Local screenshots are catalogue.png, lesson.png and review.png in test-results/before/chromium/, test-results/after/chromium/ and test-results/after/webkit/. The review capture uses a synthetic four-ply mate during analysis. The catalogue captures use a fresh profile without a study queue.
- No fixed coach sentences changed or added. Recommended next is a catalogue label. No voice assets changed.

## Still to check

Physical iPhone Safari and installed PWA safe areas, browser chrome, touch scrolling, keyboard behavior and audible output remain unverified. Long explanations and checkpoints can still require scrolling. The layout assertions cover the opening lesson start, not every lesson state. No live deployment or device update was tested.
