"""Audio recording transcription supporting local Whisper or mock fallback."""
from dataclasses import dataclass
import importlib
import importlib.util
from pathlib import Path
from typing import Union


class SttEngineUnavailableError(RuntimeError):
    """Raised when no speech-to-text engine is available and mock fallback is disabled."""


@dataclass
class SttResult:
    """Transcribed text and metadata from an audio recording."""

    text: str
    language: str
    engine: str
    is_mock: bool = False


def _try_faster_whisper(audio_path: Path, language: str) -> SttResult | None:
    if importlib.util.find_spec("faster_whisper") is None:
        return None
    fw = importlib.import_module("faster_whisper")
    try:
        model = fw.WhisperModel("tiny", device="cpu", compute_type="int8")
        lang_arg = None if language == "auto" else language
        segments, info = model.transcribe(str(audio_path), language=lang_arg)
        text = " ".join(seg.text.strip() for seg in segments).strip()
        if text:
            return SttResult(
                text=text,
                language=getattr(info, "language", language) or language,
                engine="faster-whisper",
                is_mock=False,
            )
    except Exception:
        return None
    return None


def _try_openai_whisper(audio_path: Path, language: str) -> SttResult | None:
    if importlib.util.find_spec("whisper") is None:
        return None
    whisper = importlib.import_module("whisper")
    try:
        model = whisper.load_model("tiny")
        lang_arg = None if language == "auto" else language
        result = model.transcribe(str(audio_path), language=lang_arg)
        text = str(result.get("text", "")).strip()
        if text:
            return SttResult(
                text=text,
                language=str(result.get("language", language)),
                engine="whisper",
                is_mock=False,
            )
    except Exception:
        return None
    return None


def transcribe_audio(
    audio_path: Union[str, Path],
    language: str = "auto",
    use_mock_fallback: bool = True,
) -> SttResult:
    """Transcribe an audio recording to text for Scam Shield analysis."""
    path = Path(audio_path)
    if not path.is_file() or path.stat().st_size == 0:
        raise ValueError("Audio file is missing or empty")

    for runner in (_try_faster_whisper, _try_openai_whisper):
        res = runner(path, language)
        if res is not None:
            return res

    if not use_mock_fallback:
        raise SttEngineUnavailableError(
            "No STT engine (faster_whisper/whisper) is installed and USE_MOCK_WORKER is false."
        )

    return SttResult(
        text=(
            "This is CBI Cyber Cell calling. Your Aadhaar is linked to money laundering. "
            "Stay on video call for digital arrest verification and transfer funds now."
        ),
        language="en" if language == "auto" else language,
        engine="mock-stt",
        is_mock=True,
    )
