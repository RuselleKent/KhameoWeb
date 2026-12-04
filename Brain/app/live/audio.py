"""Audio helpers for the live session. The browser sends raw PCM: 16-bit signed, little-endian, mono, 16 kHz.

The recorder appends every chunk to `audio.pcm` in the run's folder, so a browser that reconnects to the same
run keeps adding to the same recording. On stop it writes `audio.wav`, which Phase 4 transcribes and scores.
"""

import math
import wave
from array import array
from pathlib import Path

SAMPLE_RATE = 16000
BYTES_PER_SECOND = SAMPLE_RATE * 2


def loudness(pcm: bytes) -> float:
    """Root mean square of a chunk, 0 to 32768. Under about 500 is a quiet moment."""
    samples = array("h")
    samples.frombytes(pcm[: len(pcm) - len(pcm) % 2])
    if not samples:
        return 0.0
    return math.sqrt(sum(sample * sample for sample in samples) / len(samples))


class Recorder:
    def __init__(self, folder: Path):
        self.folder = folder
        self.folder.mkdir(parents=True, exist_ok=True)
        self.pcm_path = folder / "audio.pcm"
        # A reconnecting browser continues the same recording.
        self._bytes = self.pcm_path.stat().st_size if self.pcm_path.exists() else 0
        self._file = self.pcm_path.open("ab")

    @property
    def seconds(self) -> float:
        return self._bytes / BYTES_PER_SECOND

    @property
    def milliseconds(self) -> int:
        return int(self.seconds * 1000)

    def write(self, pcm: bytes) -> None:
        self._file.write(pcm)
        self._file.flush()  # on disk at once, so a quick reconnect sees all of it
        self._bytes += len(pcm)

    def finish(self) -> Path:
        """Closes the raw file and writes audio.wav next to it."""
        self._file.close()
        wav_path = self.folder / "audio.wav"
        with wave.open(str(wav_path), "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(SAMPLE_RATE)
            wav.writeframes(self.pcm_path.read_bytes())
        return wav_path

    def close(self) -> None:
        if not self._file.closed:
            self._file.close()