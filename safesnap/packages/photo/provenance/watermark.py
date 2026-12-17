"""Invisible blind DCT watermark with CRC-8 integrity and honest robustness reporting."""
from dataclasses import dataclass
import hashlib
from io import BytesIO
from pathlib import Path
from typing import List, Optional, Tuple, Union

import cv2
import numpy as np
from PIL import Image
from skimage.metrics import peak_signal_noise_ratio, structural_similarity

_COEFF_A = (3, 2)
_COEFF_B = (2, 3)
_PAYLOAD_BYTES = 4


@dataclass
class WatermarkExtractionResult:
    """Result of extracting an invisible watermark from an image."""

    payload_hex: str
    valid_crc: bool
    confidence: float
    bits_recovered: int


@dataclass
class WatermarkRobustnessEntry:
    """Honest measurement of watermark survival under a single distortion."""

    condition: str
    recovered: bool
    valid_crc: bool
    confidence: float
    bit_accuracy: float


def _crc8(data: bytes) -> int:
    crc = 0
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = ((crc << 1) ^ 0x07) & 0xFF if (crc & 0x80) else (crc << 1) & 0xFF
    return crc


def _payload_to_bits(payload_hex: str) -> List[int]:
    cleaned = payload_hex.strip().lower().replace("-", "")
    if not cleaned:
        raise ValueError("Watermark payload must not be empty")
    try:
        raw = bytes.fromhex(cleaned[:8].ljust(8, "0"))
    except ValueError:
        raw = hashlib.sha256(cleaned.encode("utf-8")).digest()[:_PAYLOAD_BYTES]

    packet = raw[:_PAYLOAD_BYTES] + bytes([_crc8(raw[:_PAYLOAD_BYTES])])
    return [(byte >> shift) & 1 for byte in packet for shift in range(7, -1, -1)]


def _bits_to_payload(bits: List[int]) -> Tuple[str, bool]:
    if len(bits) != (_PAYLOAD_BYTES + 1) * 8:
        return "", False
    out = bytearray()
    for i in range(0, len(bits), 8):
        val = 0
        for b in bits[i : i + 8]:
            val = (val << 1) | (1 if b else 0)
        out.append(val)
    payload = bytes(out[:_PAYLOAD_BYTES])
    return payload.hex(), (_crc8(payload) == out[_PAYLOAD_BYTES])


def _load_rgb_array(source: Union[str, Path, np.ndarray, Image.Image]) -> np.ndarray:
    if isinstance(source, np.ndarray):
        if source.ndim == 2:
            return np.stack([source, source, source], axis=-1).astype(np.uint8)
        return source[:, :, :3].astype(np.uint8)
    if isinstance(source, Image.Image):
        return np.asarray(source.convert("RGB"), dtype=np.uint8)
    with Image.open(source) as img:
        return np.asarray(img.convert("RGB"), dtype=np.uint8)


def embed_watermark(
    source: Union[str, Path, np.ndarray, Image.Image],
    payload: str,
    output_path: Union[str, Path, None] = None,
    strength: float = 20.0,
) -> np.ndarray:
    """Embed an invisible 40-bit DCT watermark into the luminance channel."""
    if strength <= 0:
        raise ValueError("strength must be positive")

    rgb = _load_rgb_array(source)
    h, w, _ = rgb.shape
    blocks_y = h // 8
    blocks_x = w // 8
    total_blocks = blocks_y * blocks_x
    bits = _payload_to_bits(payload)
    if total_blocks < len(bits):
        raise ValueError(f"Image ({w}x{h}) is too small for {len(bits)}-bit watermark")

    ycrcb = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb).astype(np.float32)
    y_chan = ycrcb[:, :, 0]

    for idx in range(total_blocks):
        by = (idx // blocks_x) * 8
        bx = (idx % blocks_x) * 8
        bit = bits[idx % len(bits)]

        dct = cv2.dct(y_chan[by : by + 8, bx : bx + 8])
        c_a, c_b = dct[_COEFF_A], dct[_COEFF_B]
        diff = c_a - c_b

        if bit == 1 and diff < strength:
            adjust = (strength - diff) * 0.5
            dct[_COEFF_A] = c_a + adjust
            dct[_COEFF_B] = c_b - adjust
        elif bit == 0 and diff > -strength:
            adjust = (strength + diff) * 0.5
            dct[_COEFF_A] = c_a - adjust
            dct[_COEFF_B] = c_b + adjust

        y_chan[by : by + 8, bx : bx + 8] = cv2.idct(dct)

    ycrcb[:, :, 0] = np.clip(y_chan, 0.0, 255.0)
    watermarked = cv2.cvtColor(ycrcb.astype(np.uint8), cv2.COLOR_YCrCb2RGB)

    if output_path is not None:
        dst = Path(output_path)
        dst.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(watermarked).save(dst, format="PNG")

    return watermarked


def _extract_from_rgb(rgb: np.ndarray) -> WatermarkExtractionResult:
    h, w, _ = rgb.shape
    blocks_y = h // 8
    blocks_x = w // 8
    total_blocks = blocks_y * blocks_x
    num_bits = (_PAYLOAD_BYTES + 1) * 8
    if total_blocks < num_bits:
        return WatermarkExtractionResult("", False, 0.0, 0)

    ycrcb = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb).astype(np.float32)
    y_chan = ycrcb[:, :, 0]

    votes = [0.0] * num_bits
    counts = [0] * num_bits
    for idx in range(total_blocks):
        by = (idx // blocks_x) * 8
        bx = (idx % blocks_x) * 8
        dct = cv2.dct(y_chan[by : by + 8, bx : bx + 8])
        diff = float(dct[_COEFF_A] - dct[_COEFF_B])
        bit_idx = idx % num_bits
        votes[bit_idx] += 1.0 if diff >= 0.0 else -1.0
        counts[bit_idx] += 1

    bits = [1 if votes[i] >= 0.0 else 0 for i in range(num_bits)]
    confidence = float(
        sum((abs(votes[i]) / counts[i] if counts[i] > 0 else 0.0) for i in range(num_bits))
        / num_bits
    )
    payload_hex, valid_crc = _bits_to_payload(bits)
    return WatermarkExtractionResult(payload_hex, valid_crc, round(confidence, 4), num_bits)


def extract_watermark(
    source: Union[str, Path, np.ndarray, Image.Image],
    reference_size: Optional[Tuple[int, int]] = None,
) -> WatermarkExtractionResult:
    """Extract the embedded 40-bit DCT watermark from an image."""
    rgb = _load_rgb_array(source)
    result = _extract_from_rgb(rgb)
    if result.valid_crc or reference_size is None:
        return result

    ref_w, ref_h = reference_size
    if (rgb.shape[1], rgb.shape[0]) != (ref_w, ref_h):
        resized = np.asarray(
            Image.fromarray(rgb).resize((ref_w, ref_h), Image.Resampling.LANCZOS),
            dtype=np.uint8,
        )
        retry = _extract_from_rgb(resized)
        if retry.valid_crc or retry.confidence > result.confidence:
            return retry
    return result


def compute_invisibility_metrics(
    original: Union[str, Path, np.ndarray, Image.Image],
    protected: Union[str, Path, np.ndarray, Image.Image],
) -> Tuple[float, float]:
    """Compute PSNR (dB) and SSIM between original and protected RGB images."""
    orig_arr = _load_rgb_array(original)
    prot_arr = _load_rgb_array(protected)
    if orig_arr.shape != prot_arr.shape:
        prot_arr = np.asarray(
            Image.fromarray(prot_arr).resize(
                (orig_arr.shape[1], orig_arr.shape[0]), Image.Resampling.LANCZOS
            ),
            dtype=np.uint8,
        )
    if np.array_equal(orig_arr, prot_arr):
        return 100.0, 1.0
    psnr = float(peak_signal_noise_ratio(orig_arr, prot_arr, data_range=255))
    ssim = float(structural_similarity(orig_arr, prot_arr, channel_axis=2, data_range=255))
    return round(psnr, 2), round(ssim, 4)


def _bit_accuracy(expected_hex: str, recovered_hex: str) -> float:
    if len(recovered_hex) != 8:
        return 0.0
    exp_bits = _payload_to_bits(expected_hex)[:32]
    rec_bytes = bytes.fromhex(recovered_hex)
    rec_bits = [(b >> s) & 1 for b in rec_bytes for s in range(7, -1, -1)]
    return round(sum(1 for a, b in zip(exp_bits, rec_bits) if a == b) / 32.0, 4)


def evaluate_watermark_robustness(
    source: Union[str, Path, np.ndarray, Image.Image],
    payload: str,
    strength: float = 20.0,
) -> List[WatermarkRobustnessEntry]:
    """Measure watermark survival across raw, JPEG 95/85/75/65, and resize conditions."""
    watermarked = embed_watermark(source, payload, strength=strength)
    expected_hex = _bits_to_payload(_payload_to_bits(payload))[0]
    pil_wm = Image.fromarray(watermarked)
    ref_size = pil_wm.size
    entries: List[WatermarkRobustnessEntry] = []

    def _record(condition: str, img_arr: np.ndarray) -> None:
        res = extract_watermark(img_arr, reference_size=ref_size)
        entries.append(
            WatermarkRobustnessEntry(
                condition=condition,
                recovered=res.valid_crc and (res.payload_hex == expected_hex),
                valid_crc=res.valid_crc,
                confidence=res.confidence,
                bit_accuracy=_bit_accuracy(expected_hex, res.payload_hex),
            )
        )

    _record("raw", watermarked)
    for quality in (95, 85, 75, 65):
        buf = BytesIO()
        pil_wm.save(buf, format="JPEG", quality=quality)
        buf.seek(0)
        with Image.open(buf) as decoded:
            _record(f"jpeg{quality}", np.asarray(decoded.convert("RGB"), dtype=np.uint8))

    for label, scale in (("resize75", 0.75), ("resize50", 0.50)):
        scaled = pil_wm.resize(
            (max(8, int(ref_size[0] * scale)), max(8, int(ref_size[1] * scale))),
            Image.Resampling.LANCZOS,
        )
        _record(label, np.asarray(scaled.convert("RGB"), dtype=np.uint8))

    return entries
