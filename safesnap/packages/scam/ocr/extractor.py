"""Screenshot OCR extraction supporting English, Hindi, and Telugu."""
from dataclasses import dataclass
import importlib
import importlib.util
from pathlib import Path
from typing import Union

from PIL import Image


class OcrEngineUnavailableError(RuntimeError):
    """Raised when no OCR engine is available and mock fallback is disabled."""


@dataclass
class OcrResult:
    """Extracted text and metadata from a screenshot."""

    text: str
    language: str
    engine: str
    is_mock: bool = False


_TESS_LANG_MAP = {
    "en": "eng",
    "hi": "hin",
    "te": "tel",
    "auto": "eng+hin+tel",
}


def _try_pytesseract(image_path: Path, language: str) -> OcrResult | None:
    if importlib.util.find_spec("pytesseract") is None:
        return None
    pytesseract = importlib.import_module("pytesseract")
    tess_lang = _TESS_LANG_MAP.get(language, "eng")
    try:
        with Image.open(image_path) as img:
            text = pytesseract.image_to_string(img.convert("RGB"), lang=tess_lang).strip()
        if text:
            return OcrResult(text=text, language=language, engine="tesseract", is_mock=False)
    except Exception:
        return None
    return None


def _try_easyocr(image_path: Path, language: str) -> OcrResult | None:
    if importlib.util.find_spec("easyocr") is None:
        return None
    easyocr = importlib.import_module("easyocr")
    langs = ["en", "hi", "te"] if language == "auto" else [language]
    try:
        reader = easyocr.Reader(langs, gpu=False, verbose=False)
        lines = reader.readtext(str(image_path), detail=0)
        text = "\n".join(str(line) for line in lines).strip()
        if text:
            return OcrResult(text=text, language=language, engine="easyocr", is_mock=False)
    except Exception:
        return None
    return None


def extract_text_from_image(
    image_path: Union[str, Path],
    language: str = "auto",
    use_mock_fallback: bool = True,
) -> OcrResult:
    """Extract text from a screenshot using Tesseract/EasyOCR or a dev mock fallback."""
    path = Path(image_path)
    if not path.is_file():
        raise FileNotFoundError(f"Image file not found: {path}")

    with Image.open(path) as img:
        img.verify()

    for runner in (_try_pytesseract, _try_easyocr):
        res = runner(path, language)
        if res is not None:
            return res

    if not use_mock_fallback:
        raise OcrEngineUnavailableError(
            "No OCR engine (pytesseract/easyocr) is installed and USE_MOCK_WORKER is false."
        )

    return OcrResult(
        text=(
            "URGENT: Your bank KYC is suspended. Pay Rs 4999 verification fee via UPI "
            "or face digital arrest warrant today."
        ),
        language="en" if language == "auto" else language,
        engine="mock-ocr",
        is_mock=True,
    )
