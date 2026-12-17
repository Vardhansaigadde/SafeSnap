"""Unit tests for Scam Shield OCR, STT, and analyzer services."""
from pathlib import Path

from PIL import Image
import pytest

from packages.scam.ocr import OcrEngineUnavailableError, extract_text_from_image
from packages.scam.stt import SttEngineUnavailableError, transcribe_audio


def test_ocr_mock_and_unavailable(tmp_path: Path) -> None:
    img_path = tmp_path / "screenshot.png"
    Image.new("RGB", (320, 120), color=(240, 240, 240)).save(img_path)

    res = extract_text_from_image(img_path, language="en", use_mock_fallback=True)
    assert res.text
    assert res.language == "en"

    with pytest.raises(OcrEngineUnavailableError):
        extract_text_from_image(img_path, language="en", use_mock_fallback=False)


def test_stt_mock_and_unavailable(tmp_path: Path) -> None:
    audio_path = tmp_path / "call.wav"
    audio_path.write_bytes(b"RIFF\x24\x00\x00\x00WAVEfmt ")

    res = transcribe_audio(audio_path, language="en", use_mock_fallback=True)
    assert res.text
    assert res.language == "en"

    with pytest.raises(SttEngineUnavailableError):
        transcribe_audio(audio_path, language="en", use_mock_fallback=False)
