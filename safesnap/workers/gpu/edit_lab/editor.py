"""Open-source Stable Diffusion inpainting runner for SafeSnap Edit Lab."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw


@dataclass(frozen=True)
class EditConfig:
    """Configuration for open-source inpainting edits."""

    model_id: str = "runwayml/stable-diffusion-inpainting"
    num_inference_steps: int = 20
    guidance_scale: float = 7.5
    device: str | None = None


_PIPE_CACHE: dict[tuple[str, str], Any] = {}


def _get_inpaint_pipeline(model_id: str, device: str) -> Any:
    """Lazily load and cache StableDiffusionInpaintPipeline."""
    import torch
    from diffusers import DPMSolverMultistepScheduler, StableDiffusionInpaintPipeline

    cache_key = (model_id, device)
    if cache_key not in _PIPE_CACHE:
        dtype = torch.float16 if device.startswith("cuda") else torch.float32
        pipe = StableDiffusionInpaintPipeline.from_pretrained(model_id, torch_dtype=dtype)
        pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
        pipe.safety_checker = None
        pipe.enable_attention_slicing()
        pipe.set_progress_bar_config(disable=True)
        pipe = pipe.to(device)
        _PIPE_CACHE[cache_key] = pipe
    return _PIPE_CACHE[cache_key]


def _align_multiple_of_8(image: Image.Image) -> Image.Image:
    """Ensure image dimensions are divisible by 8 for latent diffusion."""
    rgb = image.convert("RGB")
    w, h = rgb.size
    aligned_w = max(8, (w // 8) * 8)
    aligned_h = max(8, (h // 8) * 8)
    if (aligned_w, aligned_h) != (w, h):
        rgb = rgb.resize((aligned_w, aligned_h), Image.Resampling.LANCZOS)
    return rgb


def create_background_mask(size: tuple[int, int], center_ratio: float = 0.5) -> Image.Image:
    """Create a mask that preserves the center subject (0) and edits the border (255).

    Args:
        size: (width, height) of the target image.
        center_ratio: Fraction of width and height to keep unmasked in the center.

    Returns:
        Grayscale ('L') PIL Image mask.
    """
    w, h = size
    mask = Image.new("L", (w, h), 255)
    box_w = int(round(w * center_ratio))
    box_h = int(round(h * center_ratio))
    left = (w - box_w) // 2
    top = (h - box_h) // 2
    draw = ImageDraw.Draw(mask)
    draw.rectangle([left, top, left + box_w, top + box_h], fill=0)
    return mask


def edit(
    image_path: str | Path,
    prompt: str,
    seed: int = 42,
    output_path: str | Path | None = None,
    mask_path: str | Path | None = None,
    config: EditConfig | None = None,
    pipeline: Any | None = None,
) -> str:
    """Run an open-source inpainting edit on an image and save the result.

    Args:
        image_path: Path to the image to edit.
        prompt: Text prompt describing the harmless edit.
        seed: Random seed for reproducible generation.
        output_path: Optional output path. Defaults to `<stem>_edited_<seed>.png`.
        mask_path: Optional mask image path (white=edit, black=keep).
        config: Optional `EditConfig`.
        pipeline: Optional pre-loaded diffusers-compatible pipeline (for testing).

    Returns:
        String path to the saved edited PNG image.
    """
    import torch

    cfg = config or EditConfig()
    src_path = Path(image_path)
    if not src_path.exists():
        raise FileNotFoundError(f"Input image not found: {src_path}")

    out_path = (
        Path(output_path)
        if output_path is not None
        else src_path.with_name(f"{src_path.stem}_edited_{seed}.png")
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)

    with Image.open(src_path) as img:
        prepared = _align_multiple_of_8(img)

    if mask_path is not None:
        with Image.open(mask_path) as m:
            mask = m.convert("L").resize(prepared.size, Image.Resampling.NEAREST)
    else:
        mask = create_background_mask(prepared.size)

    device = cfg.device or ("cuda" if torch.cuda.is_available() else "cpu")
    pipe = pipeline if pipeline is not None else _get_inpaint_pipeline(cfg.model_id, device)
    generator = torch.Generator(device=device if pipeline is None else "cpu").manual_seed(seed)

    result = pipe(
        prompt=prompt,
        image=prepared,
        mask_image=mask,
        num_inference_steps=cfg.num_inference_steps,
        guidance_scale=cfg.guidance_scale,
        generator=generator,
    )
    edited_img = result.images[0]
    edited_img.save(out_path, format="PNG")
    return str(out_path)
