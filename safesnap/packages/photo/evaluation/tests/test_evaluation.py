"""Unit tests for packages/photo/evaluation."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from packages.photo.evaluation import (
    apply_condition,
    classify_test_result,
    compute_grade,
    compute_invisibility,
    compute_psnr,
    compute_ssim,
    evaluate,
    load_evaluation_thresholds,
    verify_effect_after_embedding,
)


def _make_pattern_image(path: Path, shift: int = 0) -> Path:
    x = np.linspace(0, 255, 64, dtype=np.uint8)
    grid = np.tile(x, (64, 1))
    rgb = np.stack([grid, np.roll(grid, shift, axis=1), 255 - grid], axis=-1)
    Image.fromarray(rgb, mode="RGB").save(path, format="PNG")
    return path


def test_apply_condition_variants(tmp_path: Path) -> None:
    src = _make_pattern_image(tmp_path / "orig.png")

    raw_p = Path(apply_condition(src, "raw", output_dir=tmp_path / "out"))
    jpg_p = Path(apply_condition(src, "jpeg85", output_dir=tmp_path / "out"))
    res_p = Path(apply_condition(src, "resize", output_dir=tmp_path / "out"))

    assert raw_p.exists() and raw_p.suffix == ".png"
    assert jpg_p.exists() and jpg_p.suffix == ".jpg"
    assert res_p.exists() and Image.open(res_p).size == (64, 64)

    with pytest.raises(ValueError):
        apply_condition(src, "unknown_cond", output_dir=tmp_path / "out")


def test_psnr_ssim_and_invisibility(tmp_path: Path) -> None:
    img_a = _make_pattern_image(tmp_path / "a.png", shift=0)
    img_b = _make_pattern_image(tmp_path / "b.png", shift=2)

    assert compute_psnr(img_a, img_a) == 100.0
    assert compute_ssim(img_a, img_a) == pytest.approx(1.0, abs=1e-4)

    inv = compute_invisibility(img_a, img_b)
    assert 0.0 < inv["psnr"] < 100.0
    assert 0.0 <= inv["ssim"] < 1.0


def test_grading_rules_and_thresholds() -> None:
    cfg = load_evaluation_thresholds()
    assert cfg["pass_ssim_threshold"] == 0.70
    assert classify_test_result(0.50) == "pass"
    assert classify_test_result(0.75) == "partial"
    assert classify_test_result(0.92) == "fail"

    strong_tests = [
        {"condition": "raw", "result": "pass"},
        {"condition": "jpeg95", "result": "pass"},
        {"condition": "jpeg85", "result": "pass"},
        {"condition": "jpeg75", "result": "pass"},
        {"condition": "resize", "result": "partial"},
    ]
    assert compute_grade(strong_tests) == "Strong"
    assert compute_grade([{"condition": "jpeg95", "result": "pass"}]) == "Partial"
    assert compute_grade([{"condition": "raw", "result": "fail"}]) == "Weak"


def test_evaluate_entrypoint(tmp_path: Path) -> None:
    orig = _make_pattern_image(tmp_path / "orig.png", shift=0)
    prot = _make_pattern_image(tmp_path / "prot.png", shift=1)

    def mock_edit(image_path: str | Path, prompt: str, seed: int, output_path: str | Path | None) -> str:
        out = Path(output_path) if output_path is not None else Path(image_path).with_name("edited.png")
        out.parent.mkdir(parents=True, exist_ok=True)
        _make_pattern_image(out, shift=30 if "prot" in str(image_path) else 0)
        return str(out)

    report = evaluate(
        original=orig,
        protected=prot,
        edit_fn=mock_edit,
        conditions=("raw", "jpeg95", "jpeg85", "jpeg75"),
        work_dir=tmp_path / "work",
        lpips_fn=lambda a, b: 0.42,
        clip_fn=lambda a, p: 0.18,
    )

    assert "invisibility" in report
    assert len(report["tests"]) == 4
    assert report["grade"] in ("Strong", "Partial", "Weak")

    # Realistic embedded image (+1/-1 pixel perturbation preserves PSNR >= 30 dB)
    embedded = tmp_path / "embedded_prot.png"
    arr = np.asarray(Image.open(orig).convert("RGB"), dtype=np.int16)
    Image.fromarray(np.clip(arr + 1, 0, 255).astype(np.uint8), mode="RGB").save(embedded, format="PNG")

    post_embed = verify_effect_after_embedding(
        original=orig,
        embedded_protected=embedded,
        edit_fn=mock_edit,
        conditions=("raw", "jpeg95"),
        work_dir=tmp_path / "post_embed_work",
        lpips_fn=lambda a, b: 0.42,
        clip_fn=lambda a, p: 0.18,
    )
    assert post_embed["invisibility_ok"] is True
    assert post_embed["disruption_ok"] is True
    assert post_embed["effect_preserved"] is True
