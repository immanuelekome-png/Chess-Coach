"""Record coach voice clips for tools/voice/lines.json with Chatterbox (run on a PC with the voice venv).

    python tools/voice/record.py [--limit N]    record missing clips, resumable
    python tools/voice/record.py --self-test    check ids and notation-to-words rules
"""
import json, pathlib, re, shutil, subprocess, sys

APP = pathlib.Path(__file__).resolve().parents[2]
LINES = APP / "tools" / "voice" / "lines.json"
VOICE = APP / "voice"


# Emotion by kind of line: (exaggeration, cfg_weight). Higher exaggeration = more feeling.
EMOTION = {"explain": (0.4, 0.5), "hint": (0.5, 0.5), "praise": (0.85, 0.3), "wrong": (0.75, 0.3), "reaction": (0.85, 0.3)}
PIECES = {"K": "king", "Q": "queen", "R": "rook", "B": "bishop", "N": "knight"}
SQ = r"[a-h][1-8]"


def voice_id(text):
    """FNV-1a 32-bit over UTF-8; must match voiceId in voice.js."""
    h = 0x811C9DC5
    for b in " ".join(text.split()).encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def speakable(text):
    """Chess notation to words for the voice; the on-screen text and its id are unchanged."""
    check = lambda c: {"+": ", check", "#": ", checkmate"}.get(c or "", "")
    t = re.sub(r"\s*→\s*", " to ", text)
    t = re.sub(r"\s*[—·]\s*", ", ", t)
    t = re.sub(r"(?<![\w/])(\d+)\.(?:\.\.)?\s+(?=[KQRBN]?[a-h]?[1-8]?x?" + SQ + r"|O-O)", r"Move \1, ", t)
    t = re.sub(r"\.\.\.(?=[KQRBNa-hO])", "", t)
    t = re.sub(r"\bO-O-O\b", "castles long", t)
    t = re.sub(r"\bO-O\b", "castles", t)
    t = re.sub(r"\b([KQRBN])[a-h]?[1-8]?(x?)(" + SQ + r")([+#]?)(?:\?\?|\?!|!\?|\?|!!|!)?",
               lambda m: PIECES[m[1]] + (" takes " if m[2] else " to ") + m[3] + check(m[4]), t)
    t = re.sub(r"\b([a-h])x(" + SQ + r")", r"\1 takes \2", t)
    t = re.sub(r"\b(" + SQ + r")=([QRBN])([+#]?)", lambda m: m[1] + " promotes to " + PIECES[m[2]] + check(m[3]), t)
    t = re.sub(r"\b(" + SQ + r")(" + SQ + r")[qrbn]?\b", r"\1 to \2", t)
    t = re.sub(r"(?<=[1-8])([+#])", lambda m: check(m[1]), t)
    t = re.sub(r"(?<=[1-8])(?:\?\?|\?!|!\?|\?)", "", t)
    t = re.sub(r"\s+,", ",", re.sub(r",\s*,", ",", t))
    return " ".join(t.split())


def chunks(text, size=220):
    """Short pieces: long inputs make the model rush or drift."""
    out = []
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        if out and len(out[-1]) + len(sentence) < size:
            out[-1] += " " + sentence
        else:
            out.append(sentence)
    return out


def write_manifest():
    ids = sorted(p.stem for p in VOICE.glob("*.mp3") if re.fullmatch(r"[0-9a-f]{8}", p.stem))
    (VOICE / "manifest.json").write_text(json.dumps({"ids": ids}) + "\n", encoding="utf-8")
    return len(ids)


def record(limit=None):
    import torch, torchaudio
    from chatterbox.tts import ChatterboxTTS
    ffmpeg = shutil.which("ffmpeg") or next(pathlib.Path.home().glob("AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg*/*/bin/ffmpeg.exe"))
    rows = json.loads(LINES.read_text(encoding="utf-8"))
    todo = [r for r in rows if not (VOICE / (r["id"] + ".mp3")).exists()][:limit]
    print(f"{len(todo)} clips to record", flush=True)
    if not todo:
        return write_manifest()
    model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
    gap = torch.zeros(1, int(model.sr * 0.25))
    for n, row in enumerate(todo, 1):
        exaggeration, cfg = EMOTION[row["kind"]]
        parts = []
        for piece in chunks(speakable(row["text"])):
            parts += [model.generate(piece, exaggeration=exaggeration, cfg_weight=cfg), gap]
        wav, tmp = VOICE / (row["id"] + ".wav"), VOICE / (row["id"] + ".tmp.mp3")
        torchaudio.save(str(wav), torch.cat(parts[:-1], dim=1), model.sr)
        subprocess.run([str(ffmpeg), "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-b:a", "64k", str(tmp)], check=True)
        tmp.replace(VOICE / (row["id"] + ".mp3"))  # a stop mid-clip never leaves a half file counted
        wav.unlink()
        print(f"{n}/{len(todo)} {row['id']} {row['kind']}", flush=True)
        write_manifest()
    return write_manifest()


def self_test():
    assert voice_id("") == "811c9dc5"
    assert voice_id("a") == "e40c292c"
    for row in json.loads(LINES.read_text(encoding="utf-8")):
        assert voice_id(row["text"]) == row["id"], row
    cases = {
        "Qh4": "queen to h4",
        "Nxf7+": "knight takes f7, check",
        "...e5": "e5",
        "O-O": "castles",
        "O-O-O": "castles long",
        "d8h4": "d8 to h4",
        "exd5": "e takes d5",
        "Look for e7 → e5.": "Look for e7 to e5.",
        "3... Nf6?? — Overlook the threat.": "Move 3, knight to f6, Overlook the threat.",
        "Promote with e8=N+.": "Promote with e8 promotes to knight, check.",
    }
    for raw, want in cases.items():
        got = speakable(raw)
        assert got == want, (raw, got, want)
    print("record.py self-test passed")


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        self_test()
    else:
        limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
        print(f"{record(limit)} clips in voice/manifest.json")
