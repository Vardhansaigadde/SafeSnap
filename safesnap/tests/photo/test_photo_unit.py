"""Unit tests for photo services, provenance, and stateless Source Finder."""
from datetime import datetime, timezone
from pathlib import Path
import time

import cv2
import httpx
import numpy as np
from PIL import Image

from apps.api.services.photo.cleanup import CleanupScheduler, delete_path, delete_paths
from apps.api.services.photo.exif_strip import has_exif_or_gps, strip_exif
from apps.api.services.photo.hashing import sha256_bytes, sha256_file
from apps.api.services.photo.job_store import JobStore
from apps.api.services.photo.resize import compute_target_size, resize_image
from apps.api.services.photo.worker_client import WorkerClient
from packages.photo.provenance.timestamp import (
    RFC3161_LABEL,
    WEAK_FALLBACK_LABEL,
    TimestampSigner,
    build_rfc3161_request,
    verify_timestamp_signature,
)
from packages.photo.provenance.watermark import (
    compute_invisibility_metrics,
    embed_watermark,
    evaluate_watermark_robustness,
    extract_watermark,
)
from packages.photo.sourcefinder.diff_map import compute_ssim_diff_map
from packages.photo.sourcefinder.finder import SourceFinder
from packages.photo.sourcefinder.matcher import match_and_align
from packages.photo.sourcefinder.phash import compute_phash, compute_phash_hex, hamming_distance


def _rich_scene(seed: int = 11, width: int = 512, height: int = 512) -> np.ndarray:
    rng = np.random.default_rng(seed)
    img = rng.integers(50, 210, size=(height, width, 3), dtype=np.uint8)
    cv2.rectangle(img, (60, 60), (220, 220), (230, 40, 40), -1)
    cv2.circle(img, (360, 180), 75, (30, 190, 90), -1)
    cv2.putText(img, "SAFESNAP", (90, 400), cv2.FONT_HERSHEY_SIMPLEX, 1.5, (255, 255, 255), 3)
    return img


def _unrelated_scene(seed: int = 999, width: int = 512, height: int = 512) -> np.ndarray:
    rng = np.random.default_rng(seed)
    img = rng.integers(10, 90, size=(height, width, 3), dtype=np.uint8)
    for y in range(0, height, 64):
        cv2.line(img, (0, y), (width, height - y), (200, 220, 40), 4)
    cv2.ellipse(img, (256, 256), (180, 60), 35, 0, 360, (40, 120, 240), -1)
    return img


def test_strip_exif_and_resize_and_hash(tmp_path: Path) -> None:
    src = tmp_path / "gps.jpg"
    img = Image.new("RGB", (1200, 900), color=(90, 130, 170))
    exif = Image.Exif()
    exif[0x010F] = "TestCam"
    exif[0x8825] = {1: "N", 2: (28.0, 36.0, 0.0)}
    img.save(src, format="JPEG", exif=exif.tobytes())
    assert has_exif_or_gps(src) is True

    cleaned = strip_exif(src, tmp_path / "clean.png")
    assert has_exif_or_gps(cleaned) is False

    assert compute_target_size(1600, 800) == (768, 384)
    assert compute_target_size(256, 128) == (512, 256)
    resized = resize_image(cleaned, tmp_path / "resized.png")
    with Image.open(resized) as r_img:
        assert r_img.size == (768, 576)

    assert sha256_bytes(resized.read_bytes()) == sha256_file(resized)


def test_timed_cleanup_and_job_store(tmp_path: Path) -> None:
    f1 = tmp_path / "a.tmp"
    f2 = tmp_path / "b.tmp"
    d1 = tmp_path / "dir_tmp"
    d1.mkdir()
    (d1 / "inner.png").write_text("img")
    f1.write_text("1")
    f2.write_text("2")

    assert delete_path(f1) is True
    assert delete_paths([f2]) == 1

    scheduler = CleanupScheduler(default_delay_seconds=0.05)
    scheduler.schedule_delete(d1)
    time.sleep(0.18)
    assert not d1.exists()
    scheduler.cancel_all()

    store = JobStore(tmp_path / "jobs.db")
    assert store.create_job("j1").status == "queued"
    assert store.get_job("missing") is None
    store.close()


def test_watermark_and_rfc3161_with_labelled_fallback(tmp_path: Path, monkeypatch) -> None:
    src = _rich_scene(seed=5)
    out_file = tmp_path / "wm.png"
    wm = embed_watermark(src, payload="deadbeef", output_path=out_file, strength=20.0)
    psnr, ssim = compute_invisibility_metrics(src, wm)
    assert psnr >= 35.0
    assert ssim >= 0.95

    extracted = extract_watermark(out_file)
    assert extracted.valid_crc is True
    assert extracted.payload_hex == "deadbeef"

    entries = evaluate_watermark_robustness(src, payload="a1b2c3d4", strength=22.0)
    assert {e.condition for e in entries} == {
        "raw",
        "jpeg95",
        "jpeg85",
        "jpeg75",
        "jpeg65",
        "resize75",
        "resize50",
    }

    # Verify RFC 3161 request DER structure and fallback label when TSA unreachable
    digest = "a" * 64
    req = build_rfc3161_request(digest)
    assert req[0] == 0x30 and bytes.fromhex(digest) in req

    def _fail_post(*args, **kwargs):
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(httpx, "post", _fail_post)
    signer = TimestampSigner(tsa_url="https://example.invalid/tsr")
    fallback_ts = signer.sign_hash(digest)
    assert fallback_ts.is_rfc3161 is False
    assert fallback_ts.label == WEAK_FALLBACK_LABEL
    assert verify_timestamp_signature(
        digest, fallback_ts.time, fallback_ts.signature, signer.public_key_pem
    )

    # Verify RFC 3161 path when TSA returns granted TimeStampResp (status=0 + token)
    class _FakeResp:
        content = bytes.fromhex("3009300302010030020500")

        def raise_for_status(self) -> None:
            return None

    monkeypatch.setattr(httpx, "post", lambda *args, **kwargs: _FakeResp())
    rfc_ts = signer.sign_hash(digest)
    assert rfc_ts.is_rfc3161 is True
    assert rfc_ts.label == RFC3161_LABEL

    fixed = signer.sign_hash_server_only(digest, at_time=datetime(2026, 1, 1, tzinfo=timezone.utc))
    assert fixed.time == "2026-01-01T00:00:00Z"


def test_stateless_source_finder_and_worker_fallback(tmp_path: Path, monkeypatch) -> None:
    orig = _rich_scene(seed=31)
    unrelated = _unrelated_scene(seed=999)

    assert len(compute_phash_hex(orig)) == 16
    assert hamming_distance(compute_phash(orig), compute_phash_hex(orig)) == 0

    edited = orig.copy()
    edited[120:200, 120:200] = [255, 255, 0]
    align = match_and_align(edited, orig, min_matches=8)
    assert align.aligned_rgb is not None

    diff = compute_ssim_diff_map(orig, align.aligned_rgb, output_path=tmp_path / "diff.png")
    assert diff.diff_rgb.shape == orig.shape

    finder = SourceFinder()
    pos = finder.compare_pair(edited, orig, diff_output_path=tmp_path / "pair_diff.png")
    assert pos.match is True
    assert pos.confidence >= 0.45

    neg = finder.compare_pair(unrelated, orig)
    assert neg.match is False

    # WorkerClient fallback: USE_MOCK_WORKER=false with failing Modal URL falls back to mock
    orig_png = tmp_path / "orig.png"
    Image.fromarray(orig).save(orig_png)

    def _modal_down(*args, **kwargs):
        raise httpx.ConnectError("modal unreachable")

    monkeypatch.setattr(httpx, "post", _modal_down)
    client = WorkerClient(
        use_mock_worker=False,
        modal_worker_url="https://modal.invalid/protect",
        mock_delay_seconds=0.0,
    )
    out = client.protect_image(orig_png, tmp_path / "prot.png", job_id="job-fb")
    assert out.worker_mode == "mock-fallback"
    assert out.protected_path.is_file()
