"""Unit tests for workers/gpu/protect and workers/gpu/edit_lab."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pytest
import torch
from PIL import Image

from workers.gpu.edit_lab import create_background_mask, edit
from workers.gpu.modal_app import protect_bytes_local
from workers.gpu.protect import (
    ProtectConfig,
    load_thresholds,
    pgd_encoder_attack,
    protect,
    protect_with_metadata,
)


def _save_dummy_image(path: Path, size: tuple[int, int] = (64, 64), color: tuple[int, int, int] = (120, 150, 180)) -> Path:
    img = Image.new("RGB", size, color=color)
    img.save(path, format="PNG")
    return path


def test_pgd_encoder_attack_respects_budget_and_reduces_latent_norm() -> None:
    def linear_encoder(x: torch.Tensor) -> torch.Tensor:
        return x.mean(dim=1, keepdim=True) * 2.0

    x = torch.full((1, 3, 16, 16), 0.5)
    eps = 16.0 / 255.0
    adv = pgd_encoder_attack(x, encoder_fn=linear_encoder, eps=eps, step_size=4.0 / 255.0, steps=10)

    assert adv.shape == x.shape
    assert torch.all(adv >= -1.0) and torch.all(adv <= 1.0)
    assert float((adv - x).abs().max()) <= (2.0 * eps) + 1e-6
    assert float(linear_encoder(adv).abs().mean()) < float(linear_encoder(x).abs().mean())


def test_protect_writes_png_with_mock_encoder(tmp_path: Path) -> None:
    src = _save_dummy_image(tmp_path / "sample.png", size=(64, 64))
    out = tmp_path / "sample_protected.png"
    cfg = ProtectConfig(eps=8.0 / 255.0, step_size=2.0 / 255.0, steps=5, target_size=64, device="cpu")

    result_path = protect(
        src,
        output_path=out,
        config=cfg,
        encoder_fn=lambda x: x * 3.0,
    )

    assert result_path == str(out)
    assert out.exists()
    with Image.open(out) as img:
        assert img.size == (64, 64)
        assert img.mode == "RGB"


def test_protect_missing_file_raises(tmp_path: Path) -> None:
    with pytest.raises(FileNotFoundError):
        protect(tmp_path / "missing.png", encoder_fn=lambda x: x)


def test_create_background_mask_preserves_center() -> None:
    mask = create_background_mask((64, 64), center_ratio=0.5)
    arr = np.asarray(mask)
    assert arr.shape == (64, 64)
    assert arr[32, 32] == 0
    assert arr[0, 0] == 255


def test_edit_runs_with_mock_pipeline(tmp_path: Path) -> None:
    src = _save_dummy_image(tmp_path / "photo.png", size=(64, 64))
    out = tmp_path / "edited.png"

    class MockPipeline:
        def __call__(self, prompt, image, mask_image, num_inference_steps, guidance_scale, generator):
            assert prompt == "change the background to a beach"
            assert image.size == mask_image.size
            edited = Image.new("RGB", image.size, color=(200, 100, 50))
            return SimpleNamespace(images=[edited])

    result_path = edit(
        src,
        prompt="change the background to a beach",
        seed=42,
        output_path=out,
        pipeline=MockPipeline(),
    )

    assert result_path == str(out)
    assert out.exists()


def test_edit_missing_file_raises(tmp_path: Path) -> None:
    with pytest.raises(FileNotFoundError):
        edit(tmp_path / "missing.png", prompt="test", pipeline=object())


def test_thresholds_and_protect_with_metadata(tmp_path: Path) -> None:
    thresholds = load_thresholds()
    assert "protection" in thresholds
    assert "evaluation" in thresholds

    src = _save_dummy_image(tmp_path / "meta.png", size=(64, 64))
    cfg = ProtectConfig(eps=8.0 / 255.0, step_size=2.0 / 255.0, steps=3, target_size=64, device="cpu")
    out_path, meta = protect_with_metadata(src, config=cfg, encoder_fn=lambda x: x * 2.0)

    assert Path(out_path).exists()
    assert meta["method"] == "photoguard-encoder-pgd"
    assert meta["format"] == "PNG"
    assert meta["width"] == 64 and meta["height"] == 64


def test_protect_bytes_local_returns_png_bytes(tmp_path: Path) -> None:
    src = _save_dummy_image(tmp_path / "bytes_in.png", size=(64, 64))
    raw_bytes = src.read_bytes()
    out_bytes = protect_bytes_local(raw_bytes, encoder_fn=lambda x: x * 2.0)
    assert out_bytes.startswith(b"\x89PNG")
