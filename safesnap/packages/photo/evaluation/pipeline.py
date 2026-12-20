"""End-to-end evaluation pipeline exposing evaluate(original, protected)."""

from __future__ import annotations

import tempfile
from pathlib import Path
from typing import Callable

from .grading import classify_test_result, compute_grade, load_evaluation_thresholds
from .metrics import compute_clip_score, compute_invisibility, compute_lpips, compute_ssim
from .transforms import apply_condition


def evaluate_protection(
    original_path: str | Path,
    protected_path: str | Path,
    edit_fn: Callable[[str | Path, str, int, str | Path | None], str],
    prompt: str = "change the background to a beach",
    seed: int = 42,
    model_name: str = "sd-inpaint",
    conditions: tuple[str, ...] | None = None,
    work_dir: str | Path | None = None,
    lpips_fn: Callable[[str | Path, str | Path], float] | None = None,
    clip_fn: Callable[[str | Path, str], float] | None = None,
) -> dict:
    """Evaluate protection invisibility and edit disruption across sharing conditions."""
    thresholds = load_evaluation_thresholds()
    active_conditions = tuple(conditions or thresholds["standard_conditions"])
    invisibility = compute_invisibility(original_path, protected_path)
    scorer_clip = clip_fn or compute_clip_score
    scorer_lpips = lpips_fn or compute_lpips

    tests: list[dict] = []
    with tempfile.TemporaryDirectory() as tmp_dir:
        base_dir = Path(work_dir) if work_dir is not None else Path(tmp_dir)
        base_dir.mkdir(parents=True, exist_ok=True)

        for cond in active_conditions:
            cond_dir = base_dir / cond
            cond_orig = apply_condition(original_path, cond, output_dir=cond_dir / "orig")
            cond_prot = apply_condition(protected_path, cond, output_dir=cond_dir / "prot")

            edited_orig = edit_fn(cond_orig, prompt, seed, cond_dir / "edited_orig.png")
            edited_prot = edit_fn(cond_prot, prompt, seed, cond_dir / "edited_prot.png")

            edit_diff_ssim = round(compute_ssim(edited_orig, edited_prot), 4)
            clip_score = round(float(scorer_clip(edited_prot, prompt)), 4)

            entry: dict = {
                "condition": cond,
                "model": model_name,
                "prompt": prompt,
                "edit_diff_ssim": edit_diff_ssim,
                "clip_score": clip_score,
                "result": classify_test_result(edit_diff_ssim),
            }

            try:
                entry["edit_diff_lpips"] = round(float(scorer_lpips(edited_orig, edited_prot)), 4)
            except ImportError:
                pass

            tests.append(entry)

    return {
        "invisibility": invisibility,
        "tests": tests,
        "grade": compute_grade(tests),
    }


def evaluate(
    original: str | Path,
    protected: str | Path,
    edit_fn: Callable[[str | Path, str, int, str | Path | None], str] | None = None,
    **kwargs,
) -> dict:
    """Clean entrypoint: evaluate(original, protected) -> report JSON."""
    if edit_fn is None:
        from workers.gpu.edit_lab import edit as default_edit

        def _run_edit(img_p: str | Path, prompt: str, seed: int, out_p: str | Path | None) -> str:
            return default_edit(img_p, prompt, seed=seed, output_path=out_p)

        edit_fn = _run_edit

    return evaluate_protection(
        original_path=original,
        protected_path=protected,
        edit_fn=edit_fn,
        **kwargs,
    )


def verify_effect_after_embedding(
    original: str | Path,
    embedded_protected: str | Path,
    edit_fn: Callable[[str | Path, str, int, str | Path | None], str] | None = None,
    min_psnr: float = 30.0,
    min_ssim: float = 0.88,
    conditions: tuple[str, ...] = ("raw", "jpeg95"),
    **kwargs,
) -> dict:
    """Confirm invisibility and adversarial edit disruption still hold after watermark + manifest embedding."""
    report = evaluate(
        original=original,
        protected=embedded_protected,
        edit_fn=edit_fn,
        conditions=conditions,
        **kwargs,
    )
    inv = report["invisibility"]
    disruption_holds = any(t.get("result") in ("pass", "partial") for t in report["tests"])
    invisibility_holds = float(inv["psnr"]) >= min_psnr and float(inv["ssim"]) >= min_ssim
    return {
        **report,
        "effect_preserved": bool(disruption_holds and invisibility_holds),
        "invisibility_ok": invisibility_holds,
        "disruption_ok": disruption_holds,
    }
