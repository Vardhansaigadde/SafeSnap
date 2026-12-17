"""Stateless Source Finder pipeline: compare suspicious + original directly (no storage)."""
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Union

import numpy as np
from PIL import Image

from packages.photo.sourcefinder.diff_map import compute_ssim_diff_map
from packages.photo.sourcefinder.matcher import load_rgb, match_and_align
from packages.photo.sourcefinder.phash import compute_phash, hamming_distance


@dataclass
class FinderMatchResult:
    """Stateless Source Finder comparison result (confidence, not legal proof)."""

    match: bool
    confidence: float
    phash_distance: int
    ssim: float
    inliers: int
    diff_map_path: Optional[Path] = None


class SourceFinder:
    """Compares a suspicious image directly against a user-supplied original (stateless)."""

    def __init__(
        self,
        confidence_threshold: float = 0.45,
        min_matches: int = 8,
    ) -> None:
        self.confidence_threshold = confidence_threshold
        self.min_matches = min_matches

    def compare_pair(
        self,
        suspicious: Union[str, Path, np.ndarray, Image.Image],
        original: Union[str, Path, np.ndarray, Image.Image],
        diff_output_path: Union[str, Path, None] = None,
    ) -> FinderMatchResult:
        """Compare ``suspicious`` and ``original`` directly without persisting originals."""
        susp_rgb = load_rgb(suspicious)
        orig_rgb = load_rgb(original)

        dist = hamming_distance(compute_phash(susp_rgb), compute_phash(orig_rgb))
        align = match_and_align(susp_rgb, orig_rgb, min_matches=self.min_matches)

        phash_score = max(0.0, 1.0 - (dist / 64.0))
        if align.aligned_rgb is not None:
            diff = compute_ssim_diff_map(orig_rgb, align.aligned_rgb)
            feature_score = min(1.0, align.inliers / 40.0) * max(0.3, align.inlier_ratio)
            ssim_score = max(0.0, diff.ssim)
            confidence = 0.25 * phash_score + 0.40 * feature_score + 0.35 * ssim_score
            if ssim_score < 0.25 and dist > 4:
                confidence *= 0.5
            confidence = round(min(1.0, confidence), 4)
            aligned_or_susp = align.aligned_rgb
        else:
            diff = compute_ssim_diff_map(orig_rgb, susp_rgb)
            ssim_score = max(0.0, diff.ssim)
            confidence = round(0.45 * phash_score + 0.55 * ssim_score, 4)
            if dist > 16 and ssim_score < 0.7:
                confidence = round(confidence * 0.5, 4)
            aligned_or_susp = susp_rgb

        is_match = confidence >= self.confidence_threshold
        out_path: Optional[Path] = None
        if diff_output_path is not None:
            out_path = Path(diff_output_path)
            compute_ssim_diff_map(orig_rgb, aligned_or_susp, output_path=out_path)

        return FinderMatchResult(
            match=is_match,
            confidence=confidence,
            phash_distance=dist,
            ssim=diff.ssim,
            inliers=align.inliers,
            diff_map_path=out_path,
        )
