"""Scam Shield OCR package for Telugu, Hindi, and English screenshot text extraction."""
from packages.scam.ocr.extractor import (
    OcrEngineUnavailableError,
    OcrResult,
    extract_text_from_image,
)

__all__ = ["OcrEngineUnavailableError", "OcrResult", "extract_text_from_image"]
