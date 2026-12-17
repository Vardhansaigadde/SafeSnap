"""Mock worker outputs used when USE_MOCK_WORKER=true or as fallback."""
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

from apps.api.models.photo_schemas import GradeLabel, TestResultSchema


def build_mock_tests() -> Tuple[List[TestResultSchema], GradeLabel]:
    """Return mock robustness evaluation entries matching the photo report contract."""
    tests = [
        TestResultSchema(
            condition="raw",
            model="sd-inpaint",
            prompt="change the background to a beach",
            edit_diff_ssim=0.41,
            clip_score=0.21,
            result="pass",
        ),
        TestResultSchema(
            condition="jpeg95",
            model="sd-inpaint",
            prompt="change the background to a beach",
            edit_diff_ssim=0.46,
            clip_score=0.23,
            result="pass",
        ),
        TestResultSchema(
            condition="jpeg85",
            model="sd-inpaint",
            prompt="change the background to a beach",
            edit_diff_ssim=0.58,
            clip_score=0.26,
            result="partial",
        ),
        TestResultSchema(
            condition="jpeg75",
            model="sd-inpaint",
            prompt="change the background to a beach",
            edit_diff_ssim=0.72,
            clip_score=0.29,
            result="fail",
        ),
        TestResultSchema(
            condition="resize",
            model="sd-inpaint",
            prompt="change the background to a beach",
            edit_diff_ssim=0.75,
            clip_score=0.30,
            result="fail",
        ),
    ]
    return tests, "Partial"


def generate_mock_protected_png(original_path: Path, protected_path: Path) -> Path:
    """Create a deterministic mock-protected PNG before provenance watermarking."""
    protected_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(original_path) as img:
        arr = np.asarray(img.convert("RGB"), dtype=np.int16)

    yy, xx = np.indices((arr.shape[0], arr.shape[1]))
    pattern = np.where(((yy + xx) % 2) == 0, 1, -1)[:, :, None]
    perturbed = np.clip(arr + pattern, 0, 255).astype(np.uint8)
    Image.fromarray(perturbed).save(protected_path, format="PNG")
    return protected_path
