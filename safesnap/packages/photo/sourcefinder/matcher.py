"""ORB/SIFT keypoint feature matching and RANSAC homography alignment."""
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Tuple, Union

import cv2
import numpy as np
from PIL import Image


@dataclass
class AlignmentResult:
    """Result of matching and aligning a suspicious image onto an original image."""

    aligned_rgb: Optional[np.ndarray]
    good_matches: int
    inliers: int
    inlier_ratio: float
    detector: str


def load_rgb(source: Union[str, Path, np.ndarray, Image.Image]) -> np.ndarray:
    """Load an image source as an uint8 RGB numpy array."""
    if isinstance(source, np.ndarray):
        if source.ndim == 2:
            return np.stack([source, source, source], axis=-1).astype(np.uint8)
        return source[:, :, :3].astype(np.uint8)
    if isinstance(source, Image.Image):
        return np.asarray(source.convert("RGB"), dtype=np.uint8)
    with Image.open(source) as img:
        return np.asarray(img.convert("RGB"), dtype=np.uint8)


def _match_with_detector(
    suspicious_gray: np.ndarray,
    original_gray: np.ndarray,
    use_sift: bool = False,
) -> Tuple[list, list, list, str]:
    if use_sift:
        detector = cv2.SIFT_create(nfeatures=1000)
        norm = cv2.NORM_L2
        name = "SIFT"
    else:
        detector = cv2.ORB_create(nfeatures=1200)
        norm = cv2.NORM_HAMMING
        name = "ORB"

    kp_s, des_s = detector.detectAndCompute(suspicious_gray, None)
    kp_o, des_o = detector.detectAndCompute(original_gray, None)
    if des_s is None or des_o is None or len(kp_s) < 4 or len(kp_o) < 4:
        return kp_s or [], kp_o or [], [], name

    knn = cv2.BFMatcher(norm, crossCheck=False).knnMatch(des_s, des_o, k=2)
    good = [pair[0] for pair in knn if len(pair) == 2 and pair[0].distance < 0.78 * pair[1].distance]
    return kp_s, kp_o, good, name


def match_and_align(
    suspicious: Union[str, Path, np.ndarray, Image.Image],
    original: Union[str, Path, np.ndarray, Image.Image],
    min_matches: int = 8,
) -> AlignmentResult:
    """Align ``suspicious`` into ``original``'s coordinate space using ORB with SIFT fallback."""
    susp_rgb = load_rgb(suspicious)
    orig_rgb = load_rgb(original)
    susp_gray = cv2.cvtColor(susp_rgb, cv2.COLOR_RGB2GRAY)
    orig_gray = cv2.cvtColor(orig_rgb, cv2.COLOR_RGB2GRAY)

    kp_s, kp_o, good, name = _match_with_detector(susp_gray, orig_gray, use_sift=False)
    if len(good) < min_matches:
        s_kp_s, s_kp_o, s_good, s_name = _match_with_detector(susp_gray, orig_gray, use_sift=True)
        if len(s_good) > len(good):
            kp_s, kp_o, good, name = s_kp_s, s_kp_o, s_good, s_name

    if len(good) < min_matches:
        return AlignmentResult(None, len(good), 0, 0.0, name)

    src_pts = np.float32([kp_s[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
    dst_pts = np.float32([kp_o[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
    homography, mask = cv2.findHomography(src_pts, dst_pts, cv2.RANSAC, 5.0)
    if homography is None or mask is None:
        return AlignmentResult(None, len(good), 0, 0.0, name)

    inliers = int(mask.ravel().sum())
    inlier_ratio = round(inliers / len(good), 4)
    if inliers < min_matches:
        return AlignmentResult(None, len(good), inliers, inlier_ratio, name)

    h, w, _ = orig_rgb.shape
    aligned = cv2.warpPerspective(susp_rgb, homography, (w, h))
    return AlignmentResult(aligned, len(good), inliers, inlier_ratio, name)
