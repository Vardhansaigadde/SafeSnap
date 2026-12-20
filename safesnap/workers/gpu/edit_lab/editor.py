"""Open-source Stable Diffusion inpainting runner for SafeSnap Edit Lab."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable
import warnings

from PIL import Image, ImageDraw


class EditRestrictedError(PermissionError):
    """Raised by SafeSnap's compliant editor when a protected policy disallows editing."""

    def __init__(self, message: str, policy_id: str = "") -> None:
        super().__init__(message)
        self.error = "EDIT_RESTRICTED"
        self.message = message
        self.policy_id = policy_id

    def to_dict(self) -> dict[str, str]:
        return {
            "error": self.error,
            "message": self.message,
            "policy_id": self.policy_id,
        }


def check_edit_policy(
    image_path: str | Path,
    registry: Any | None = None,
    public_keys: Any | None = None,
    verifier_fn: Callable[[str | Path], Any] | None = None,
) -> dict[str, Any]:
    """Verify image protection policy before editing; refuse valid/recovered ai_editing=notAllowed."""
    if verifier_fn is not None:
        raw_res = verifier_fn(image_path)
        res = raw_res.to_dict() if hasattr(raw_res, "to_dict") else dict(raw_res)
    else:
        from packages.photo.provenance.verify import verify_image

        res = verify_image(image_path, registry=registry, public_keys=public_keys).to_dict()

    status = str(res.get("status", "not_found"))
    policy_id = str(res.get("policy_id", ""))
    policy_payload = res.get("policy") if isinstance(res.get("policy"), dict) else {}
    ai_editing = str(policy_payload.get("policy", {}).get("ai_editing", ""))

    if status in ("valid", "recovered") and ai_editing == "notAllowed":
        raise EditRestrictedError(
            message=(
                f"Edit refused: image carries a {status} SafeSnap protection policy "
                f"(ai_editing=notAllowed)."
            ),
            policy_id=policy_id,
        )

    if status == "probable" and ai_editing == "notAllowed":
        warning_msg = (
            f"Probable SafeSnap protection policy match (policy_id={policy_id}, "
            f"confidence={res.get('confidence', 0.0)}): ai_editing=notAllowed."
        )
        warnings.warn(warning_msg, UserWarning, stacklevel=2)
        res["warning"] = warning_msg

    return res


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
    registry: Any | None = None,
    public_keys: Any | None = None,
    verifier_fn: Callable[[str | Path], Any] | None = None,
) -> str:
    """Run an open-source inpainting edit on an image and save the result.

    Enforces SafeSnap protection policies via ``check_edit_policy`` before editing.
    """
    cfg = config or EditConfig()
    src_path = Path(image_path)
    if not src_path.exists():
        raise FileNotFoundError(f"Input image not found: {src_path}")

    check_edit_policy(
        src_path,
        registry=registry,
        public_keys=public_keys,
        verifier_fn=verifier_fn,
    )

    import torch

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
