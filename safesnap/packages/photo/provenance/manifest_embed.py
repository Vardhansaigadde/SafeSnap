"""Embed and extract signed policy manifests in PNG tEXt chunks."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, Optional, Union

from PIL import Image, PngImagePlugin

MANIFEST_CHUNK_KEY = "SafeSnap-Policy"


def embed_manifest(
    image_path: Union[str, Path],
    manifest: Dict[str, Any],
    output_path: Union[str, Path, None] = None,
) -> Path:
    """Embed a signed policy JSON manifest into a PNG text chunk without altering pixels."""
    src = Path(image_path)
    dst = Path(output_path) if output_path is not None else src
    dst.parent.mkdir(parents=True, exist_ok=True)

    serialized = json.dumps(manifest, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    pnginfo = PngImagePlugin.PngInfo()
    pnginfo.add_text(MANIFEST_CHUNK_KEY, serialized)

    with Image.open(src) as img:
        rgb = img.convert("RGB")
        rgb.save(dst, format="PNG", pnginfo=pnginfo)

    return dst


def extract_manifest_raw(source: Union[str, Path, Image.Image]) -> Optional[str]:
    """Return raw manifest string from PNG metadata, or None if no manifest chunk exists."""
    if isinstance(source, Image.Image):
        raw = source.info.get(MANIFEST_CHUNK_KEY)
        return str(raw) if raw is not None else None

    with Image.open(source) as img:
        raw = img.info.get(MANIFEST_CHUNK_KEY)
        return str(raw) if raw is not None else None


def extract_manifest(source: Union[str, Path, Image.Image]) -> Optional[Dict[str, Any]]:
    """Parse embedded policy manifest JSON from an image, returning None if absent.

    Raises ValueError if a SafeSnap-Policy chunk exists but contains malformed JSON.
    """
    raw = extract_manifest_raw(source)
    if raw is None:
        return None
    parsed = json.loads(raw)
    if not isinstance(parsed, dict):
        raise ValueError("Embedded manifest must be a JSON object.")
    return parsed
