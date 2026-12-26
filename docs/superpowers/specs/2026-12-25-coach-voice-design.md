# Coach voice: design

## Why

The coach only writes. The user wants a teacher that talks while it trains them, with real emotion (excited at a checkmate, a groan at a blunder), not a flat robot voice. It must work in Academy as an interactive teacher, the way commercial chess lesson apps do it, and in games.

## Goals

- Academy speaks: every lesson, puzzle and drill step is read aloud, and the teacher reacts to the user's moves (right, wrong, stuck, finished).
- Games get short emotional reactions to the coach's verdicts. The detailed explanation stays on screen as text.
- Works offline on the iPhone and costs nothing per use.

## Non-goals

- No live AI voice and no answers to free questions (option 2, declined for now).
- No change to lesson content, teaching level, bot difficulty or saved data.

## Anti-goals

- A robotic or flat voice. The user approved the Chatterbox test clips (2026-12-25); anything worse is a failure.
- Sound that plays when the user did not expect it or cannot stop it.
- A big first download that slows the app's start or breaks offline startup.

## Approaches considered

1. **Recorded clips, made once on the user's PC (chosen).** Open-source Chatterbox (MIT) on the RTX 4050 records every authored line ahead of time. Free, offline, instant, emotional. Cannot speak lines written on the fly.
2. **Live expressive voice service.** Speaks everything, could answer questions; needs internet, an account key on the device and a cost per message. Declined.
3. **ElevenLabs recordings.** Best emotion, but paid; vidIQ credits are at 0. Not needed: the user rated the free voice "really good".

## Design

**Recording (a script in the repo, run on the PC, not in the app).** `tools/voice/record.py` reads the authored lines out of `index.html` (the `lessons`, `academyPuzzles` and `academyDrills` tables, plus a fixed list of feedback and reaction lines), turns chess notation into words before speaking (for example `...e5` to "e5", `Qh4` to "queen to h4"), and records each with an emotion setting by kind of line:

| Kind | Emotion (exaggeration) |
|------|------------------------|
| Explanations, goals, tips | calm, 0.4 |
| Hints | 0.5 |
| Correct move, checkmate, completed | high, 0.8–0.9 |
| Wrong move, blunder | 0.7–0.8 |

Each clip is converted to a small mono MP3 with ffmpeg and saved as `voice/<id>.mp3`, where `id` is a short hash of the exact text shown on screen. The script skips lines that already have a clip, so editing a lesson re-records only that line. The voice is Chatterbox's built-in default voice, the one in the approved test.

**Playback (in the app).** One small function, `speak(text)`, hashes the on-screen text, plays `voice/<id>.mp3` if it exists and stays silent if not. Academy calls it where it already sets instructions, explanations and feedback. Games call it from `notifyCoach` with a short reaction chosen from the message (blunder, mistake, good move, checkmate, win, loss), never the full analysis. A new line stops the one before it.

**Controls.** A "Coach voice" on/off switch in settings, on by default, saved with the other settings. A small speaker button next to the lesson text replays the line. Sound only starts after the user has tapped something (iPhone requires it anyway).

**Offline.** Clips are not part of the first install. The service worker keeps each clip after its first play, so lessons already heard work offline. (Shortcut: a "download all lessons for offline" button can come later if the user wants it.)

**Tests.** A dependency-free check that every authored line has a clip and that `speak` stays silent for unknown text and when the switch is off; browser tests that the switch and replay button work and that turning voice off stops sound. The test suites run with audio stubbed.

## Releases

1. rc.42: recording script, `speak`, settings switch, Academy voiced, game reactions.
2. Later, only if wanted: offline download button, more voices.

## Left to the builder

The exact hash, the notation-to-words rules, the reaction wording, MP3 bitrate, and where the replay button sits within the existing charcoal and violet design.
