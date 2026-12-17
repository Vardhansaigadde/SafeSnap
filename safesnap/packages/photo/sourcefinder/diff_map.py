"""SSIM difference map rendering for stateless Source Finder and Protection Reports."""
from dataclasses import dataclass
from pathlib import Path
from typing import Union

import cv2
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity

from packages.photo.sourcefinder.matcher import load_rgb


@dataclass
class DiffMapResult:
    """Computed SSIM score and rendered difference-map image."""

    ssim: float
    diff_rgb: np.ndarray


def compute_ssim_diff_map(
    reference: Union[str, Path, np.ndarray, Image.Image],
    comparison: Union[str, Path, np.ndarray, Image.Image],
    output_path: Union[str, Path, None] = None,
) -> DiffMapResult:
    """Compute structural similarity and highlight altered regions in a color heatmap overlay."""
    ref_rgb = load_rgb(reference)
    comp_rgb = load_rgb(comparison)
    if comp_rgb.shape[:2] != ref_rgb.shape[:2]:
        comp_rgb = cv2.resize(
            comp_rgb,
            (ref_rgb.shape[1], ref_rgb.shape[0]),
            interpolation=cv2.INTER_AREA,
        )

    ref_gray = cv2.cvtColor(ref_rgb, cv2.COLOR_RGB2GRAY)
    comp_gray = cv2.cvtColor(comp_rgb, cv2.COLOR_RGB2GRAY)

    score, ssim_map = structural_similarity(ref_gray, comp_gray, full=True, data_range=255)
    diff_intensity = np.clip((1.0 - ssim_map) * 255.0, 0.0, 255.0).astype(np.uint8)
    heatmap_bgr = cv2.applyColorMap(diff_intensity, cv2.COLORMAP_INFERNO)
    heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)
    overlay = cv2.addWeighted(comp_rgb, 0.55, heatmap_rgb, 0.45, 0)

    if output_path is not None:
        dst = Path(output_path)
        dst.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(overlay).save(dst, format="PNG")

    return DiffMapResult(ssim=round(float(score), 4), diff_rgb=overlay)
