"""Aspect-ratio-preserving image resizing service (512-768 px target)."""
from pathlib import Path
from typing import Tuple, Union

from PIL import Image


def compute_target_size(
    width: int,
    height: int,
    min_dim: int = 512,
    max_dim: int = 768,
) -> Tuple[int, int]:
    """Compute resized dimensions keeping aspect ratio with longest side in [min_dim, max_dim]."""
    if width <= 0 or height <= 0:
        raise ValueError(f"Image dimensions must be positive, got ({width}, {height})")
    if min_dim <= 0 or max_dim < min_dim:
        raise ValueError(f"Invalid target bounds: min_dim={min_dim}, max_dim={max_dim}")

    longest = max(width, height)
    if longest > max_dim:
        scale = max_dim / longest
    elif longest < min_dim:
        scale = min_dim / longest
    else:
        return width, height

    return max(1, int(round(width * scale))), max(1, int(round(height * scale)))


def resize_image(
    input_path: Union[str, Path],
    output_path: Union[str, Path, None] = None,
    min_dim: int = 512,
    max_dim: int = 768,
) -> Path:
    """Resize an image so its longest side lies within [min_dim, max_dim] preserving aspect ratio."""
    src = Path(input_path)
    dst = Path(output_path) if output_path is not None else src
    dst.parent.mkdir(parents=True, exist_ok=True)

    with Image.open(src) as img:
        target_size = compute_target_size(img.width, img.height, min_dim=min_dim, max_dim=max_dim)
        if target_size == img.size and dst == src:
            return dst
        resized = (
            img.copy()
            if target_size == img.size
            else img.resize(target_size, Image.Resampling.LANCZOS)
        )
        fmt = img.format or ("PNG" if dst.suffix.lower() == ".png" else "JPEG")
        save_kwargs = {"format": fmt}
        if fmt.upper() == "JPEG":
            if resized.mode != "RGB":
                resized = resized.convert("RGB")
            save_kwargs["quality"] = 95
        resized.save(dst, **save_kwargs)

    return dst
