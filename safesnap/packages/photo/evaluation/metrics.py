"""Image quality, perceptual similarity, and text-image alignment metrics."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image


def _load_rgb_array(image_path: str | Path, target_size: tuple[int, int] | None = None) -> np.ndarray:
    """Load an image as a float64 RGB array in [0, 255]."""
    with Image.open(image_path) as img:
        rgb = img.convert("RGB")
        if target_size is not None and rgb.size != target_size:
            rgb = rgb.resize(target_size, Image.Resampling.LANCZOS)
        return np.asarray(rgb, dtype=np.float64)


def compute_psnr(image_a_path: str | Path, image_b_path: str | Path) -> float:
    """Compute Peak Signal-to-Noise Ratio (dB) between two images."""
    with Image.open(image_a_path) as img_a:
        size_a = img_a.size
    arr_a = _load_rgb_array(image_a_path)
    arr_b = _load_rgb_array(image_b_path, target_size=size_a)

    mse = float(np.mean((arr_a - arr_b) ** 2))
    if mse == 0.0:
        return 100.0
    return float(10.0 * math.log10((255.0 ** 2) / mse))


def compute_ssim(image_a_path: str | Path, image_b_path: str | Path) -> float:
    """Compute Structural Similarity Index (SSIM) in [0, 1] between two images."""
    with Image.open(image_a_path) as img_a:
        size_a = img_a.size
    arr_a = _load_rgb_array(image_a_path)
    arr_b = _load_rgb_array(image_b_path, target_size=size_a)

    try:
        from skimage.metrics import structural_similarity

        score = structural_similarity(arr_a, arr_b, data_range=255.0, channel_axis=2)
        return float(score)
    except ImportError:
        c1 = (0.01 * 255.0) ** 2
        c2 = (0.03 * 255.0) ** 2
        mu_a = arr_a.mean(axis=(0, 1))
        mu_b = arr_b.mean(axis=(0, 1))
        var_a = arr_a.var(axis=(0, 1))
        var_b = arr_b.var(axis=(0, 1))
        cov = np.mean((arr_a - mu_a) * (arr_b - mu_b), axis=(0, 1))
        num = (2.0 * mu_a * mu_b + c1) * (2.0 * cov + c2)
        den = (mu_a ** 2 + mu_b ** 2 + c1) * (var_a + var_b + c2)
        return float(np.mean(num / den))


def compute_invisibility(original_path: str | Path, protected_path: str | Path) -> dict[str, float]:
    """Compute invisibility metrics (PSNR and SSIM) between original and protected images."""
    return {
        "psnr": round(compute_psnr(original_path, protected_path), 4),
        "ssim": round(compute_ssim(original_path, protected_path), 4),
    }


_LPIPS_CACHE: dict[tuple[str, str], Any] = {}


def compute_lpips(
    image_a_path: str | Path,
    image_b_path: str | Path,
    net: str = "alex",
    model: Any | None = None,
) -> float:
    """Compute LPIPS perceptual distance between two images (higher = more different)."""
    import torch

    with Image.open(image_a_path) as img_a:
        size_a = img_a.size
    arr_a = _load_rgb_array(image_a_path) / 127.5 - 1.0
    arr_b = _load_rgb_array(image_b_path, target_size=size_a) / 127.5 - 1.0

    device = "cuda" if torch.cuda.is_available() else "cpu"
    t_a = torch.from_numpy(arr_a).permute(2, 0, 1).unsqueeze(0).float().to(device)
    t_b = torch.from_numpy(arr_b).permute(2, 0, 1).unsqueeze(0).float().to(device)

    if model is None:
        import lpips

        cache_key = (net, device)
        if cache_key not in _LPIPS_CACHE:
            _LPIPS_CACHE[cache_key] = lpips.LPIPS(net=net).to(device).eval()
        model = _LPIPS_CACHE[cache_key]

    with torch.no_grad():
        dist = model(t_a, t_b)
    return float(dist.item())


_CLIP_CACHE: dict[tuple[str, str, str], tuple[Any, Any, Any]] = {}


def compute_clip_score(
    image_path: str | Path,
    prompt: str,
    model_name: str = "ViT-B-32",
    pretrained: str = "laion2b_s34b_b79k",
) -> float:
    """Compute cosine similarity between image and text prompt using OpenCLIP."""
    import open_clip
    import torch

    device = "cuda" if torch.cuda.is_available() else "cpu"
    cache_key = (model_name, pretrained, device)
    if cache_key not in _CLIP_CACHE:
        model, _, preprocess = open_clip.create_model_and_transforms(model_name, pretrained=pretrained)
        model = model.to(device).eval()
        tokenizer = open_clip.get_tokenizer(model_name)
        _CLIP_CACHE[cache_key] = (model, preprocess, tokenizer)

    model, preprocess, tokenizer = _CLIP_CACHE[cache_key]
    with Image.open(image_path) as img:
        image_input = preprocess(img.convert("RGB")).unsqueeze(0).to(device)
    text_input = tokenizer([prompt]).to(device)

    with torch.no_grad():
        img_feat = model.encode_image(image_input)
        txt_feat = model.encode_text(text_input)
        img_feat = img_feat / img_feat.norm(dim=-1, keepdim=True)
        txt_feat = txt_feat / txt_feat.norm(dim=-1, keepdim=True)
        similarity = (img_feat @ txt_feat.T).item()
    return float(similarity)
