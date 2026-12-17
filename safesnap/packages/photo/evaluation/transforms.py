"""Image degradation transforms simulating real-world sharing conditions."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

STANDARD_CONDITIONS: tuple[str, ...] = ("raw", "jpeg95", "jpeg85", "jpeg75", "resize")


def apply_condition(
    image_path: str | Path,
    condition: str,
    output_dir: str | Path | None = None,
) -> str:
    """Apply a sharing/compression condition to an image and return the output path."""
    src = Path(image_path)
    if not src.exists():
        raise FileNotFoundError(f"Image not found: {src}")

    out_dir = Path(output_dir) if output_dir is not None else src.parent
    out_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(src) as img:
        rgb = img.convert("RGB")
        if condition == "raw":
            out_path = out_dir / f"{src.stem}_raw.png"
            rgb.save(out_path, format="PNG")
            return str(out_path)

        if condition.startswith("jpeg"):
            try:
                quality = int(condition.removeprefix("jpeg"))
            except ValueError as exc:
                raise ValueError(f"Unsupported condition: {condition}") from exc
            if not 1 <= quality <= 100:
                raise ValueError(f"JPEG quality must be in [1, 100], got {quality}")
            out_path = out_dir / f"{src.stem}_{condition}.jpg"
            rgb.save(out_path, format="JPEG", quality=quality)
            return str(out_path)

        if condition == "resize":
            w, h = rgb.size
            down_w = max(8, (int(round(w * 0.75)) // 8) * 8)
            down_h = max(8, (int(round(h * 0.75)) // 8) * 8)
            downscaled = rgb.resize((down_w, down_h), Image.Resampling.BILINEAR)
            restored = downscaled.resize((w, h), Image.Resampling.BILINEAR)
            out_path = out_dir / f"{src.stem}_resize.png"
            restored.save(out_path, format="PNG")
            return str(out_path)

    raise ValueError(f"Unsupported condition: {condition}")
