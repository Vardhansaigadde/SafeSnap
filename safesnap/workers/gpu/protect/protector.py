"""PhotoGuard-style PGD encoder attack for SafeSnap."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image

DEFAULT_THRESHOLDS_PATH = Path(__file__).resolve().parents[1] / "thresholds.yaml"


def load_thresholds(path: str | Path | None = None) -> dict:
    """Load fixed protection and evaluation thresholds from YAML."""
    cfg_path = Path(path) if path is not None else DEFAULT_THRESHOLDS_PATH
    if not cfg_path.exists():
        return {}
    try:
        import yaml

        data = yaml.safe_load(cfg_path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except ImportError:
        return {}


@dataclass(frozen=True)
class ProtectConfig:
    """Configuration for PhotoGuard-style encoder perturbation."""

    eps: float = 12.0 / 255.0
    step_size: float = 2.0 / 255.0
    steps: int = 50
    target_size: int = 512
    model_id: str = "runwayml/stable-diffusion-inpainting"
    device: str | None = None

    @classmethod
    def from_thresholds(cls, path: str | Path | None = None) -> "ProtectConfig":
        """Build a ProtectConfig from workers/gpu/thresholds.yaml."""
        prot = load_thresholds(path).get("protection", {})
        return cls(
            eps=float(prot.get("eps", cls.eps)),
            step_size=float(prot.get("step_size", cls.step_size)),
            steps=int(prot.get("steps", cls.steps)),
            target_size=int(prot.get("target_size", cls.target_size)),
            model_id=str(prot.get("model_id", cls.model_id)),
        )


_VAE_CACHE: dict[tuple[str, str], object] = {}


def _get_sd_vae_encoder(model_id: str, device: str) -> Callable:
    """Lazily load and cache the Stable Diffusion VAE encoder."""
    import torch
    from diffusers import AutoencoderKL

    cache_key = (model_id, device)
    if cache_key not in _VAE_CACHE:
        dtype = torch.float16 if device.startswith("cuda") else torch.float32
        vae = AutoencoderKL.from_pretrained(model_id, subfolder="vae", torch_dtype=dtype)
        vae = vae.to(device)
        vae.eval()
        for param in vae.parameters():
            param.requires_grad_(False)
        _VAE_CACHE[cache_key] = vae

    vae = _VAE_CACHE[cache_key]

    def encode_fn(x_norm: "torch.Tensor") -> "torch.Tensor":
        target_dtype = next(vae.parameters()).dtype
        return vae.encode(x_norm.to(dtype=target_dtype)).latent_dist.mean.float()

    return encode_fn


def _prepare_image(image: Image.Image, target_size: int) -> Image.Image:
    """Convert to RGB and ensure dimensions are multiples of 8 near target_size."""
    rgb = image.convert("RGB")
    w, h = rgb.size
    if w != target_size or h != target_size:
        scale = target_size / max(w, h)
        new_w = max(8, (int(round(w * scale)) // 8) * 8)
        new_h = max(8, (int(round(h * scale)) // 8) * 8)
        rgb = rgb.resize((new_w, new_h), Image.Resampling.LANCZOS)
    return rgb


def pgd_encoder_attack(
    image_tensor: "torch.Tensor",
    encoder_fn: Callable[["torch.Tensor"], "torch.Tensor"],
    eps: float = 12.0 / 255.0,
    step_size: float = 2.0 / 255.0,
    steps: int = 50,
) -> "torch.Tensor":
    """Run PGD in [-1, 1] space to push the encoder latent toward zero.

    Args:
        image_tensor: Float tensor of shape (1, 3, H, W) scaled to [-1, 1].
        encoder_fn: Differentiable callable mapping [-1, 1] image to latent tensor.
        eps: L-infinity perturbation budget in [0, 1] pixel space.
        step_size: PGD step size in [0, 1] pixel space.
        steps: Number of PGD iterations.

    Returns:
        Protected tensor of shape (1, 3, H, W) in [-1, 1].
    """
    import torch
    import torch.nn.functional as F

    if steps <= 0 or eps <= 0:
        return image_tensor.detach().clone()

    # [-1, 1] has width 2.0 compared to [0, 1] width 1.0.
    eps_scaled = 2.0 * eps
    step_scaled = 2.0 * step_size

    x_orig = image_tensor.detach().float()
    delta = torch.zeros_like(x_orig, requires_grad=True)

    for _ in range(steps):
        x_adv = torch.clamp(x_orig + delta, -1.0, 1.0)
        latent = encoder_fn(x_adv)
        loss = F.mse_loss(latent, torch.zeros_like(latent))
        loss.backward()

        with torch.no_grad():
            grad_sign = delta.grad.sign()
            delta.data = torch.clamp(delta.data - step_scaled * grad_sign, -eps_scaled, eps_scaled)
            delta.data = torch.clamp(x_orig + delta.data, -1.0, 1.0) - x_orig
            delta.grad.zero_()

    return torch.clamp(x_orig + delta.detach(), -1.0, 1.0)


def protect_with_metadata(
    image_path: str | Path,
    output_path: str | Path | None = None,
    config: ProtectConfig | None = None,
    encoder_fn: Callable | None = None,
) -> tuple[str, dict]:
    """Apply PhotoGuard-style protection and return (protected_path, metadata)."""
    import torch

    cfg = config or ProtectConfig.from_thresholds()
    src_path = Path(image_path)
    if not src_path.exists():
        raise FileNotFoundError(f"Input image not found: {src_path}")

    out_path = (
        Path(output_path)
        if output_path is not None
        else src_path.with_name(f"{src_path.stem}_protected.png")
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)

    device = cfg.device or ("cuda" if torch.cuda.is_available() else "cpu")
    enc = encoder_fn or _get_sd_vae_encoder(cfg.model_id, device)

    with Image.open(src_path) as img:
        prepared = _prepare_image(img, cfg.target_size)

    arr = np.asarray(prepared, dtype=np.float32) / 255.0
    tensor_01 = torch.from_numpy(arr).permute(2, 0, 1).unsqueeze(0).to(device)
    tensor_norm = tensor_01 * 2.0 - 1.0

    adv_norm = pgd_encoder_attack(
        tensor_norm,
        encoder_fn=enc,
        eps=cfg.eps,
        step_size=cfg.step_size,
        steps=cfg.steps,
    )

    adv_01 = torch.clamp((adv_norm.squeeze(0).cpu() + 1.0) / 2.0, 0.0, 1.0)
    adv_uint8 = (adv_01.permute(1, 2, 0).numpy() * 255.0).round().astype(np.uint8)
    out_img = Image.fromarray(adv_uint8, mode="RGB")
    out_img.save(out_path, format="PNG")

    metadata = {
        "method": "photoguard-encoder-pgd",
        "model_id": cfg.model_id,
        "eps": round(cfg.eps, 6),
        "step_size": round(cfg.step_size, 6),
        "steps": cfg.steps,
        "width": out_img.width,
        "height": out_img.height,
        "format": "PNG",
    }
    return str(out_path), metadata


def protect(
    image_path: str | Path,
    output_path: str | Path | None = None,
    config: ProtectConfig | None = None,
    encoder_fn: Callable | None = None,
) -> str:
    """Apply PhotoGuard-style protection to an image and save it as PNG."""
    out_path, _ = protect_with_metadata(
        image_path=image_path,
        output_path=output_path,
        config=config,
        encoder_fn=encoder_fn,
    )
    return out_path
