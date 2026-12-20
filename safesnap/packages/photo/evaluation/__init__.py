"""Evaluation metrics, degradation transforms, and grading for SafeSnap."""

from .grading import classify_test_result, compute_grade, load_evaluation_thresholds
from .metrics import (
    compute_clip_score,
    compute_invisibility,
    compute_lpips,
    compute_psnr,
    compute_ssim,
)
from .pipeline import evaluate, evaluate_protection, verify_effect_after_embedding
from .transforms import STANDARD_CONDITIONS, apply_condition

__all__ = [
    "STANDARD_CONDITIONS",
    "apply_condition",
    "classify_test_result",
    "compute_clip_score",
    "compute_grade",
    "compute_invisibility",
    "compute_lpips",
    "compute_psnr",
    "compute_ssim",
    "evaluate",
    "evaluate_protection",
    "load_evaluation_thresholds",
    "verify_effect_after_embedding",
]
