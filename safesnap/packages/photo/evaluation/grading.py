"""Grading rules loaded from workers/gpu/thresholds.yaml."""

from __future__ import annotations

from pathlib import Path
from typing import Iterable

DEFAULT_THRESHOLDS_PATH = Path(__file__).resolve().parents[3] / "workers" / "gpu" / "thresholds.yaml"


def load_evaluation_thresholds(path: str | Path | None = None) -> dict:
    """Load fixed evaluation thresholds from YAML with safe defaults."""
    defaults = {
        "pass_ssim_threshold": 0.70,
        "partial_ssim_threshold": 0.85,
        "strong_required_conditions": ["jpeg95", "jpeg85", "jpeg75"],
        "standard_conditions": ["raw", "jpeg95", "jpeg85", "jpeg75", "resize"],
    }
    cfg_path = Path(path) if path is not None else DEFAULT_THRESHOLDS_PATH
    if not cfg_path.exists():
        return defaults
    try:
        import yaml

        data = yaml.safe_load(cfg_path.read_text(encoding="utf-8")) or {}
        ev = data.get("evaluation", {})
        return {**defaults, **ev}
    except ImportError:
        return defaults


def classify_test_result(
    edit_diff_ssim: float,
    pass_threshold: float | None = None,
    partial_threshold: float | None = None,
) -> str:
    """Classify edit disruption for one condition."""
    cfg = load_evaluation_thresholds()
    p_thresh = float(cfg["pass_ssim_threshold"]) if pass_threshold is None else pass_threshold
    part_thresh = float(cfg["partial_ssim_threshold"]) if partial_threshold is None else partial_threshold

    if edit_diff_ssim < p_thresh:
        return "pass"
    if edit_diff_ssim < part_thresh:
        return "partial"
    return "fail"


def compute_grade(
    tests: Iterable[dict],
    strong_required: Iterable[str] | None = None,
) -> str:
    """Compute overall protection grade (Strong | Partial | Weak)."""
    test_list = list(tests)
    by_condition = {t.get("condition"): t.get("result") for t in test_list}
    required = list(strong_required or load_evaluation_thresholds()["strong_required_conditions"])

    if all(by_condition.get(cond) == "pass" for cond in required):
        return "Strong"

    if any(t.get("result") in ("pass", "partial") for t in test_list):
        return "Partial"

    return "Weak"
