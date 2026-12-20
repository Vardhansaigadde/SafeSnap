"""Measure watermark ID & policy verification decode rate across distortions."""
from __future__ import annotations

import argparse
from io import BytesIO
import json
from pathlib import Path
import sys
import tempfile
from typing import Dict, List

import numpy as np
from PIL import Image

from packages.photo.provenance.manifest_embed import embed_manifest
from packages.photo.provenance.policy import create_policy, derive_watermark_id
from packages.photo.provenance.registry import PolicyRegistry
from packages.photo.provenance.signing import PolicySigner
from packages.photo.provenance.verify import verify_image
from packages.photo.provenance.watermark import _bit_accuracy
from packages.photo.provenance.watermark_id import decode_watermark_id, embed_watermark_id
from packages.photo.sourcefinder.phash import compute_phash_hex


def _synthetic_photo(size: tuple[int, int] = (512, 512), seed: int = 7) -> Image.Image:
    """Create a realistic smooth-gradient + structured synthetic test photo."""
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w]
    base = np.zeros((h, w, 3), dtype=np.float32)
    base[:, :, 0] = 60 + 140 * (xx / max(1, w - 1))
    base[:, :, 1] = 80 + 110 * (yy / max(1, h - 1))
    base[:, :, 2] = 170 - 90 * (xx / max(1, w - 1))
    rng = np.random.default_rng(seed)
    noise = rng.normal(0.0, 4.0, size=(h, w, 3))
    arr = np.clip(base + noise, 0, 255).astype(np.uint8)
    arr[90:240, 110:270] = [205, 85, 75]
    arr[220:390, 230:410] = [45, 165, 120]
    return Image.fromarray(arr, mode="RGB")


def _apply_distortions(protected_img: Image.Image) -> Dict[str, Image.Image]:
    variants: Dict[str, Image.Image] = {}
    w, h = protected_img.size

    for q in (95, 85, 75):
        buf = BytesIO()
        protected_img.save(buf, format="JPEG", quality=q)
        buf.seek(0)
        variants[f"jpeg{q}"] = Image.open(buf).convert("RGB")

    variants["resize50"] = protected_img.resize(
        (max(8, w // 2), max(8, h // 2)), Image.Resampling.LANCZOS
    )

    crop_x = max(1, int(round(w * 0.025)))
    crop_y = max(1, int(round(h * 0.025)))
    variants["crop5"] = protected_img.crop((crop_x, crop_y, w - crop_x, h - crop_y))

    # Simulated screenshot: slight crop + resize + JPEG 85 re-encode
    shot = variants["crop5"].resize((int(w * 0.85), int(h * 0.85)), Image.Resampling.BILINEAR)
    sbuf = BytesIO()
    shot.save(sbuf, format="JPEG", quality=85)
    sbuf.seek(0)
    variants["screenshot"] = Image.open(sbuf).convert("RGB")
    return variants


def run_robustness_benchmark(image_path: Path | None = None) -> List[dict]:
    """Run JPEG 95/85/75, 50% resize, 5% crop, and screenshot decode/verify checks."""
    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp = Path(tmp_dir)
        base_img = (
            Image.open(image_path).convert("RGB").resize((512, 512), Image.Resampling.LANCZOS)
            if image_path is not None
            else _synthetic_photo()
        )
        wm_path = tmp / "wm.png"
        final_path = tmp / "protected.png"

        policy_id = "pol_robust_bench"
        watermark_id = derive_watermark_id(policy_id)
        embed_watermark_id(base_img, watermark_id=watermark_id, output_path=wm_path)

        signer = PolicySigner()
        registry = PolicyRegistry(tmp / "bench_registry.db")
        fp = compute_phash_hex(wm_path)
        policy = create_policy(fingerprint=fp, key_id=signer.key_id, policy_id=policy_id)
        bundle = signer.sign(policy.to_dict())
        registry.register(bundle.payload, bundle.signature, watermark_id, signer.public_key_pem)
        embed_manifest(wm_path, bundle.to_dict(), output_path=final_path)

        with Image.open(final_path) as prot_img:
            prot_rgb = prot_img.convert("RGB")
            variants = _apply_distortions(prot_rgb)

        rows: List[dict] = []
        for cond, dist_img in variants.items():
            dist_path = tmp / f"{cond}.png"
            dist_img.save(dist_path, format="PNG")
            wm_res = decode_watermark_id(dist_img, reference_size=(512, 512))
            verify_res = verify_image(dist_path, registry=registry, public_keys=[signer.public_key])
            bit_acc = _bit_accuracy(watermark_id, wm_res.watermark_id) if wm_res.watermark_id else 0.0
            rows.append(
                {
                    "condition": cond,
                    "watermark_recovered": bool(wm_res.valid_crc and wm_res.watermark_id == watermark_id),
                    "decode_rate": round(float(bit_acc), 4),
                    "verify_status": verify_res.status,
                    "verify_method": verify_res.method,
                    "confidence": verify_res.confidence,
                }
            )
        registry.close()
        return rows


def main() -> int:
    parser = argparse.ArgumentParser(description="Measure v0.2 policy & watermark robustness.")
    parser.add_argument("--image", type=Path, default=None, help="Optional test image path.")
    parser.add_argument("--json", action="store_true", help="Emit JSON output.")
    args = parser.parse_args()

    rows = run_robustness_benchmark(args.image)
    if args.json:
        print(json.dumps(rows, indent=2))
    else:
        print(f"{'Condition':<12} {'WM Decoded':<12} {'Decode Rate':<12} {'Verify Status':<14} {'Method'}")
        print("-" * 68)
        for r in rows:
            print(
                f"{r['condition']:<12} {str(r['watermark_recovered']):<12} "
                f"{r['decode_rate']:<12.2%} {r['verify_status']:<14} {r['verify_method']}"
            )
    return 0


if __name__ == "__main__":
    sys.exit(main())
