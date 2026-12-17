"""EXIF and metadata stripping service."""
from pathlib import Path
from typing import Union

from PIL import Image, ImageOps


def _clean_pixel_copy(img: Image.Image) -> Image.Image:
    """Return a pixel-only copy without EXIF, GPS, XMP, or embedded metadata."""
    transposed = ImageOps.exif_transpose(img)
    target_mode = "RGBA" if transposed.mode in ("RGBA", "LA") else "RGB"
    if transposed.mode == "P" and "transparency" in transposed.info:
        target_mode = "RGBA"
    converted = transposed if transposed.mode == target_mode else transposed.convert(target_mode)
    return Image.frombytes(target_mode, converted.size, converted.tobytes())


def strip_exif(
    input_path: Union[str, Path],
    output_path: Union[str, Path, None] = None,
    output_format: str = "PNG",
) -> Path:
    """Re-save an image without EXIF, GPS, or other embedded metadata."""
    src = Path(input_path)
    dst = Path(output_path) if output_path is not None else src
    dst.parent.mkdir(parents=True, exist_ok=True)

    with Image.open(src) as img:
        clean = _clean_pixel_copy(img)

    save_kwargs = {"format": output_format}
    if output_format.upper() == "JPEG":
        if clean.mode != "RGB":
            clean = clean.convert("RGB")
        save_kwargs["quality"] = 95

    clean.save(dst, **save_kwargs)
    return dst


def has_exif_or_gps(image_path: Union[str, Path]) -> bool:
    """Return True if the image file contains any EXIF or GPS metadata."""
    with Image.open(image_path) as img:
        exif = img.getexif()
        if exif and len(exif) > 0:
            return True
        if "exif" in img.info or "XML:com.adobe.xmp" in img.info:
            return True
    return False
