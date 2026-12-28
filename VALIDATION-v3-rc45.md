# Chess Coach 3.0.0-rc.45 validation

These checks ran on the local Windows worktree before publication. All game and archive fixtures were synthetic.

## Release checks

- All 41 non-voice suites from tests/run-regressions.cjs passed when run separately with the voice suite excluded. The new Settings privacy check first failed with “Privacy section missing” and passed after the change.
- npm.cmd test passed with 55 Chromium checks. npm.cmd run test:webkit passed with 32 checks. The browser voice tests use simulated playback. Clip coverage and audible output were not verified during recording.
- Chromium at 390 × 900 and 1440 × 900 opened Settings and expanded Privacy. The text fit without horizontal overflow, outside the lesson voice areas. With service workers blocked and no account connected, the page made no off-origin requests during this check.
- The app skips automatic registration on HTTP. After manual service worker registration in a fresh Chromium localhost context, chess-coach-v300-rc45 held 49 files. An offline reload displayed rc.45 and opened Settings. This did not test the hosted HTTPS registration path or an upgrade from rc.44.

## Privacy audit

Reviewed app, worker, engine and status requests, including fetch, XMLHttpRequest, sendBeacon, analytics and external links. The hosted app loads its own assets and uses the Chess.com public archive API for a connected or imported username. Original opens a game on Chess.com on request. Only the optional Windows launcher loads /profile.json and can post a question and summary data to /coach-note on loopback. No app analytics or developer upload endpoint was found.

## Still to verify

On a physical iPhone, check Safari and the Home Screen app separately. Verify the upgrade from rc.44 with existing games and practice progress, offline startup, Privacy and export controls, touch interaction, and audible lesson replay and alerts. WebKit emulation does not establish those results.
