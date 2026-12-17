"""Scam Shield Speech-to-Text (STT) package for call recording transcription."""
from packages.scam.stt.transcriber import (
    SttEngineUnavailableError,
    SttResult,
    transcribe_audio,
)

__all__ = ["SttEngineUnavailableError", "SttResult", "transcribe_audio"]
