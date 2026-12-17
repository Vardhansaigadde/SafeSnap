"""Stateless Source Finder package: pHash, ORB/SIFT homography, SSIM diff map."""
from packages.photo.sourcefinder.diff_map import DiffMapResult, compute_ssim_diff_map
from packages.photo.sourcefinder.finder import FinderMatchResult, SourceFinder
from packages.photo.sourcefinder.matcher import AlignmentResult, match_and_align
from packages.photo.sourcefinder.phash import (
    compute_phash,
    compute_phash_hex,
    hamming_distance,
)

__all__ = [
    "AlignmentResult",
    "DiffMapResult",
    "FinderMatchResult",
    "SourceFinder",
    "compute_phash",
    "compute_phash_hex",
    "compute_ssim_diff_map",
    "hamming_distance",
    "match_and_align",
]
