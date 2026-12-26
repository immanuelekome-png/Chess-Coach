# Coach voice clips

The app speaks pre-recorded clips: `voice/<id>.mp3`, where `id` is the FNV-1a hash of the exact text on screen (`voiceId` in `voice.js`). Text without a clip stays silent.

After changing any Academy text or `VOICE_REACTIONS` in `voice.js`:

1. `node tools/voice/collect-lines.cjs` opens every lesson in Chromium and rewrites `tools/voice/lines.json`.
2. `python tools/voice/record.py` records only the missing clips with Chatterbox (free, open source) and rewrites `voice/manifest.json`. It resumes where it stopped; `--limit N` records a batch. Needs a Python 3.12 venv with `torch==2.6.0` (CUDA build), `chatterbox-tts==0.1.7` and ffmpeg. About 25 s per clip on an RTX 4050.
3. `python tools/voice/record.py --self-test` checks ids and the notation-to-words rules.
4. `npm run test:voice` fails if any collected line has no clip.

Old clips are never deleted automatically; remove unused ones by hand if a lesson is rewritten.
