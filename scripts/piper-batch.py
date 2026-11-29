"""Batch Piper speech for lesson lines.

Chinese: zh_CN chaowen (CC0). English: en_US ljspeech (public domain).
Both are shifted higher with rubberband so they sit in a younger range.
No official Piper child voice has a license we can ship.
"""

import json
import subprocess
import sys
import wave
from pathlib import Path

from piper import PiperVoice
from piper.config import SynthesisConfig

VOICE = {
    "zh": ("zh_CN-chaowen-medium.onnx", 1.12, "1.414213562"),
    "en": ("en_US-ljspeech-medium.onnx", 1.08, "1.189207115"),
}


def kind_for(text: str) -> str:
    return "zh" if any("\u4e00" <= char <= "\u9fff" for char in text) else "en"


def main() -> None:
    voice_dir = Path(sys.argv[1])
    jobs = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
    loaded: dict[str, PiperVoice] = {}

    def voice(kind: str) -> PiperVoice:
        if kind not in loaded:
            model = voice_dir / VOICE[kind][0]
            loaded[kind] = PiperVoice.load(model, download_dir=voice_dir)
        return loaded[kind]

    for index, job in enumerate(jobs, start=1):
        text = job["text"].strip()
        dest = Path(job["dest"])
        if not text:
            continue
        kind = kind_for(text)
        _, scale, pitch = VOICE[kind]
        dest.parent.mkdir(parents=True, exist_ok=True)
        wav = dest.with_suffix(".wav")
        with wave.open(str(wav), "wb") as handle:
            voice(kind).synthesize_wav(text, handle, syn_config=SynthesisConfig(length_scale=scale, volume=0.92))
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(wav),
                "-af",
                f"rubberband=pitch={pitch},alimiter=limit=0.89",
                "-ar",
                "22050",
                "-ac",
                "1",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "64k",
                str(dest),
            ],
            check=True,
        )
        wav.unlink(missing_ok=True)
        if index % 40 == 0:
            print(f"已合成 {index}/{len(jobs)}", flush=True)
    print(f"语音 {len(jobs)} 条 · 中文 chaowen+6 半音 · 英文 ljspeech+3 半音", flush=True)


if __name__ == "__main__":
    main()
