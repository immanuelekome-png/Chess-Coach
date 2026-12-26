# Coach Voice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Academy text and live-coach verdicts are spoken in pre-recorded emotional clips, offline, with an on/off switch (release 3.0.0-rc.42).

**Architecture:** A new `voice.js` (loaded like `personal.js`) watches the three Academy text elements and plays `voice/<id>.mp3`, where `id` is the FNV-1a hash of the shown text, if `voice/manifest.json` lists it. A Node collector runs the app's script in the existing `node:vm` fixture, opens every lesson and records every line shown; a Python script records the missing lines with Chatterbox on the PC.

**Tech Stack:** plain JS (no build), HTMLAudioElement, service worker Cache API, Node `node:vm` tests, Playwright browser tests, Python 3.12 + chatterbox-tts 0.1.7 + ffmpeg (PC only, never shipped).

**Spec:** `docs/superpowers/specs/2026-12-25-coach-voice-design.md`

## Global Constraints

- Release version `3.0.0-rc.42` synced in `index.html` (APP_VERSION), `sw.js` (BUILD and `CACHE='chess-coach-v300-rc42'`), `package.json`, `build.json`.
- No new npm dependency. Recording tools live in `tools/voice/` and use a local Python venv (not committed; see tools/voice/README.md).
- Voice: Chatterbox built-in default voice. Exaggeration by kind: explanation/goal/tip `0.4`, hint `0.5`, praise/checkmate/completed `0.85`, wrong move/blunder `0.75`; cfg_weight `0.5` for 0.4–0.5, `0.3` for the rest.
- Setting key `cc-voice` (`'0'` = off; anything else or missing = on). Default on.
- Sound only after a user tap; a rejected `play()` is ignored silently.
- Never touch saved games, progress, results or existing `cc-*` keys. The repo is public: synthetic data only.
- Charcoal and violet design, existing navigation (AGENTS.md).

## Review Focus

1. Turning the switch off mid-clip stops sound at once and nothing queued plays afterwards.
2. Fast taps or moves: a new line stops the current clip; clips never overlap.
3. Text with no clip (changed wording, Stockfish practice text, labs) stays silent with no error and no network retry loop.
4. Offline with an unheard clip: silent, no error, the lesson still works.
5. Installing a new release must not delete already-cached voice clips (voice cache name must not start with `chess-coach-`).

---

### Task 1: `voice.js` core (hash, manifest, speak queue, switch)

**Files:**
- Create: `voice.js`
- Modify: `index.html` (add `<script src="voice.js"></script>` after the `personal.js` tag)
- Test: `tests/voice-regressions.cjs`, register `'voice'` in `tests/run-regressions.cjs`, add `"test:voice": "node tests/voice-regressions.cjs"` to `package.json`

**Interfaces:**
- Produces (globals): `voiceId(text: string) -> string` (8 lowercase hex chars, FNV-1a 32-bit over UTF-8 bytes of `text.trim().replace(/\s+/g,' ')`); `speak(lines: string[]) -> void` (stops current clip and queue, then plays each listed line in order, skipping unlisted ones); `stopVoice() -> void`; `setVoiceEnabled(on: boolean) -> void` (writes `cc-voice`, calls `stopVoice()` when off); `voiceEnabled() -> boolean`; `replayVoice() -> void` (replays the last `speak` lines).
- Manifest: `voice/manifest.json` is `{"ids":["xxxxxxxx",...]}`, fetched once at start; until loaded, `speak` does nothing.
- Test hook, same pattern as personal.js: `if(typeof ccVoiceTestHook==='function')ccVoiceTestHook({voiceId,speak,stopVoice,setVoiceEnabled,voiceEnabled,replayVoice,state:()=>({queue,current})})`.

- [ ] **Step 1: Write the failing tests** in `tests/voice-regressions.cjs`, loading `voice.js` in a `node:vm` context with a fake `Audio` class (records `src`, `play()` returns a resolved promise, `pause()` records), a fake `localStorage`, and a `fetch` returning the manifest `{"ids":[voiceId('Hello'), voiceId('Second line')]}`:
  - `voiceId('')==='811c9dc5'`, `voiceId('a')==='e40c292c'`, `voiceId('  Hello   world ')===voiceId('Hello world')`.
  - `speak(['Hello','Unknown','Second line'])` plays `voice/<id Hello>.mp3`, then on the `ended` event `voice/<id Second line>.mp3`; `Unknown` is skipped.
  - A second `speak(['Second line'])` during the first clip pauses the first and clears the queue.
  - `setVoiceEnabled(false)` pauses the current clip, empties the queue, stores `cc-voice='0'`, and later `speak` plays nothing.
  - A `play()` that rejects with `NotAllowedError` throws nothing and leaves the queue empty.
  - `speak` before the manifest has loaded plays nothing; a manifest fetch that throws leaves voice silent with no error.
- [ ] **Step 2: Run** `node tests/voice-regressions.cjs`. Expected: FAIL (voice.js missing).
- [ ] **Step 3: Implement `voice.js`** with one reused `Audio` element; read `cc-voice` at start.
- [ ] **Step 4: Run** `node tests/voice-regressions.cjs` and `npm run test:regression`. Expected: all PASS.
- [ ] **Step 5: Commit** `Add coach voice playback core`.

### Task 2: Academy and game hooks, switch and replay button

**Files:**
- Modify: `voice.js`, `index.html` (settings markup next to `#soundEnabled`, replay button in the lesson panel, two call sites)
- Test: `tests/voice-regressions.cjs`, `tests/study-browser.cjs` or a new `tests/voice-browser.cjs` added to `tests/run-tests.cjs`

**Interfaces:**
- Consumes: Task 1 globals.
- Produces: `voiceReaction(kind: 'best'|'mistake'|'blunder'|'checkmate'|'win'|'loss'|'draw') -> void` (speaks one line chosen at random from `VOICE_REACTIONS[kind]`); `VOICE_REACTIONS` (exported on the test hook, 3 lines per kind, plain English with no notation).
- Academy: a `MutationObserver` on `#lessonInstructions`, `#lessonExplanation`, `#lessonFeedback` gathers changes in one microtask and calls `speak` with the changed elements' text in that order (instructions, explanation, feedback).
- Game: in `index.html` right after `const message=coachingMessage(...)` call `window.voiceReaction?.(kind)`, where `kind` is `'checkmate'` if `after` is checkmate, `'blunder'`/`'mistake'` for those labels, `'best'` for `Best`, otherwise nothing. In `saveGameResult` after the outcome is known, call `window.voiceReaction?.('win'|'loss'|'draw')` from the player's side (no call for imported or watch games, matching its existing early return).
- UI: `<label class="coordinate-control"><input id="voiceEnabled" type="checkbox"> Coach voice</label>` beside `#soundEnabled`; `<button id="lessonReplay" type="button" aria-label="Replay the coach">🔊</button>` next to `#lessonInstructions`, styled with the existing lesson button classes.

- [ ] **Step 1: Write the failing tests:**
  - vm: `voiceReaction('blunder')` calls `speak` with one line from `VOICE_REACTIONS.blunder`; an unknown kind does nothing.
  - browser (Chromium, audio stubbed via `page.addInitScript` replacing `Audio` and serving a two-id manifest): opening a lesson plays its instruction clip; tapping `#lessonReplay` plays it again; unchecking `#voiceEnabled` stops playback and survives reload (`localStorage['cc-voice']==='0'`); no page errors at 390×844 and 1440×900, no horizontal overflow.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the observer, `voiceReaction`, markup and the two `index.html` call sites.
- [ ] **Step 4: Run** `npm run test:regression`, `npm test`, `npm run test:webkit`. Expected: all PASS; existing counts unchanged plus the new tests.
- [ ] **Step 5: Commit** `Speak Academy lessons and live-coach verdicts`.

### Task 3: Offline voice cache in the service worker

**Files:**
- Modify: `sw.js`
- Test: `tests/offline-worker-regressions.cjs`

**Interfaces:**
- Add `'./voice.js'` and `'./voice/manifest.json'` to `ASSETS`. Add `VOICE_CACHE='coach-voice-1'`. Fetch handler: GET requests under `rootPath+'voice/'` ending `.mp3` go to `serveVoice(request)`: cache-first in `VOICE_CACHE`, else network, storing ok responses; network failure with no cached copy returns `new Response('',{status:504})`.
- The activate cleanup keeps deleting only `chess-coach-*` caches, so `coach-voice-1` survives releases.

- [ ] **Step 1: Write the failing tests:** a voice clip is fetched from the network once and served from `coach-voice-1` the second time; offline with no cached copy returns 504 without throwing; activate of a new build leaves `coach-voice-1` in place.
- [ ] **Step 2: Run** `node tests/offline-worker-regressions.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `serveVoice` and the routing.
- [ ] **Step 4: Run** `npm run test:regression`. Expected: PASS (including "all offline precache assets exist", which needs `voice/manifest.json` to exist; commit an empty `{"ids":[]}` in this task).
- [ ] **Step 5: Commit** `Cache coach voice clips offline across releases`.

### Task 4: Line collector

**Files:**
- Create: `tools/voice/collect-lines.cjs` (writes `tools/voice/lines.json`, committed)

**Interfaces:**
- Output: `[{"id":"xxxxxxxx","text":"...","kind":"explain"|"hint"|"praise"|"wrong"|"reaction"}]`, unique by id, sorted by id.
- Method: load `index.html`'s script in the same `node:vm` setup as `tests/core-regressions.cjs`, but make `#lessonInstructions`, `#lessonExplanation`, `#lessonFeedback` objects whose `textContent` setter records the text. For every `[title]` in `Object.values(lessons).flat()`, call `openLesson(title,...)`; then for each step play one legal wrong move (if any differs from the expected one) and the expected move via `submitLessonMove(academyState, move)`, recording everything shown. Skip `'Review your mistake'` (Stockfish text, not recordable). Add every `VOICE_REACTIONS` line as `reaction`. Kind for Academy lines: instructions/explanation → `explain`; feedback matching `/hint|look for|try /i` → `hint`; `/checkmate|correct|complete|well done|excellent|great/i` → `praise`; else feedback → `wrong`.
- Self-check at the end of the script: assert at least one line per kind and that every `academyPuzzles[*].note` is in the output; print the count of lines and total characters.

- [ ] **Step 1: Run** `node tools/voice/collect-lines.cjs`. Expected: prints the line and character counts; the self-check passes.
- [ ] **Step 2: Commit** `Collect every spoken coach line`.

### Task 5: Recorder

**Files:**
- Create: `tools/voice/record.py`, `tools/voice/README.md` (how to run, ~10 lines)
- Test: self-check inside `record.py --self-test`

**Interfaces:**
- Consumes: `tools/voice/lines.json`.
- Produces: `voice/<id>.mp3` (mono, 64 kbps, via `ffmpeg -i x.wav -ac 1 -b:a 64k`) for every line without a file, and rewrites `voice/manifest.json` with the ids that have a file. Never deletes clips.
- `speakable(text) -> str`: turns notation into words before recording, e.g. `Qh4`→`queen to h4`, `Nxf7+`→`knight takes f7, check`, `...e5`→`e5`, `O-O`→`castles`, UCI `d8h4`→`d8 to h4`, `→` and `·` → commas. The on-screen text and its id stay unchanged.
- Python `voice_id(text)` must equal the JS `voiceId`.
- Runs in batches (`--limit N`) and resumes, so a low-memory stop loses nothing.

- [ ] **Step 1: Write `--self-test`:** `voice_id('')=='811c9dc5'`, `voice_id('a')=='e40c292c'`, and the five `speakable` examples above.
- [ ] **Step 2: Run** `.venv/Scripts/python tools/voice/record.py --self-test`. Expected: FAIL, then implement, then PASS.
- [ ] **Step 3: Run** `record.py --limit 10` and play two clips locally to check that notation is spoken as words.
- [ ] **Step 4: Commit** `Add coach voice recorder`.

### Task 6: Record everything, coverage check, release rc.42

**Files:**
- Create: `voice/*.mp3`, `VALIDATION-v3-rc42.md`
- Modify: `voice/manifest.json`, `tests/voice-regressions.cjs`, `CHANGELOG.md`, `AGENTS.md`, `ROADMAP.md`, version files (Global Constraints)

- [ ] **Step 1: Add the coverage test:** every id in `tools/voice/lines.json` is in `voice/manifest.json` and has a file in `voice/`; it fails until the recording is done.
- [ ] **Step 2: Record:** run `record.py` in the background, with FL Studio closed, resuming if stopped. Expected: the coverage test passes.
- [ ] **Step 3: Bump the version** in all four files; add the rc.42 CHANGELOG entry, an AGENTS.md paragraph (voice.js, re-run the collector and recorder after changing lesson text) and the ROADMAP item.
- [ ] **Step 4: Run** `npm run test:regression`, `npm test`, `npm run test:webkit`; check the app manually in Chromium at both widths. Write `VALIDATION-v3-rc42.md` with only what was verified and the iPhone checks still needed.
- [ ] **Step 5: Commit**, push the branch, open the PR. Ask the user before merging.
