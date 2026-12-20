"""32-bit watermark ID embedding and decoding built on packages.photo.provenance.watermark."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Tuple, Union

import numpy as np
from PIL import Image

from packages.photo.provenance.watermark import embed_watermark, extract_watermark


@dataclass(frozen=True)
class WatermarkIdResult:
    """Decoded 32-bit watermark ID and CRC-8 integrity status."""

    watermark_id: str
    valid_crc: bool
    confidence: float


def _normalize_id(watermark_id: str) -> str:
    cleaned = (watermark_id or "").strip().lower().replace("-", "")
    if len(cleaned) != 8:
        raise ValueError("watermark_id must be an 8-character (32-bit) hex string")
    int(cleaned, 16)
    return cleaned


def embed_watermark_id(
    source: Union[str, Path, np.ndarray, Image.Image],
    watermark_id: str,
    output_path: Union[str, Path, None] = None,
    strength: float = 20.0,
) -> np.ndarray:
    """Embed a 32-bit hex ``watermark_id`` (with CRC-8) into the image luminance channel."""
    normalized = _normalize_id(watermark_id)
    return embed_watermark(source, payload=normalized, output_path=output_path, strength=strength)


def decode_watermark_id(
    source: Union[str, Path, np.ndarray, Image.Image],
    reference_size: Optional[Tuple[int, int]] = None,
) -> WatermarkIdResult:
    """Decode the embedded 32-bit watermark ID and validate its CRC-8 checksum."""
    res = extract_watermark(source, reference_size=reference_size)
    return WatermarkIdResult(
        watermark_id=res.payload_hex if res.valid_crc else "",
        valid_crc=res.valid_crc,
        confidence=res.confidence,
    )
