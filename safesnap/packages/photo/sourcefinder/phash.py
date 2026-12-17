"""64-bit DCT perceptual hashing (pHash)."""
from pathlib import Path
from typing import Union

import cv2
import numpy as np
from PIL import Image


def _to_gray_32x32(source: Union[str, Path, np.ndarray, Image.Image]) -> np.ndarray:
    if isinstance(source, np.ndarray):
        gray = (
            cv2.cvtColor(source[:, :, :3].astype(np.uint8), cv2.COLOR_RGB2GRAY)
            if source.ndim == 3
            else source.astype(np.uint8)
        )
        return cv2.resize(gray, (32, 32), interpolation=cv2.INTER_AREA).astype(np.float32)

    if isinstance(source, Image.Image):
        return np.asarray(source.convert("L").resize((32, 32), Image.Resampling.LANCZOS), dtype=np.float32)

    with Image.open(source) as img:
        return np.asarray(img.convert("L").resize((32, 32), Image.Resampling.LANCZOS), dtype=np.float32)


def compute_phash(source: Union[str, Path, np.ndarray, Image.Image]) -> int:
    """Compute a 64-bit DCT perceptual hash as an unsigned integer."""
    dct = cv2.dct(_to_gray_32x32(source))
    low_freq = dct[:8, :8].flatten()
    median = float(np.median(low_freq[1:]))
    value = 0
    for bit in (low_freq > median).astype(np.uint8):
        value = (value << 1) | int(bit)
    return value


def compute_phash_hex(source: Union[str, Path, np.ndarray, Image.Image]) -> str:
    """Compute a 16-character lowercase hex string for a 64-bit pHash."""
    return f"{compute_phash(source):016x}"


def hamming_distance(hash_a: Union[int, str], hash_b: Union[int, str]) -> int:
    """Return Hamming distance between two 64-bit perceptual hashes."""
    int_a = int(hash_a, 16) if isinstance(hash_a, str) else int(hash_a)
    int_b = int(hash_b, 16) if isinstance(hash_b, str) else int(hash_b)
    return (int_a ^ int_b).bit_count()
