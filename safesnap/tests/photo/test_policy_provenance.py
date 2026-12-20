"""Unit tests for v0.2 policy schema, Ed25519 signing, tamper failure, registry, and verify."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sqlite3

import cv2
import numpy as np
from PIL import Image

from packages.photo.provenance.manifest_embed import MANIFEST_CHUNK_KEY, embed_manifest, extract_manifest
from packages.photo.provenance.policy import canonical_json, create_policy, derive_watermark_id
from packages.photo.provenance.registry import PolicyRegistry
from packages.photo.provenance.signing import PolicySigner, verify_policy_signature
from packages.photo.provenance.verify import verify_image
from packages.photo.provenance.watermark_id import decode_watermark_id, embed_watermark_id
from packages.photo.sourcefinder.phash import compute_phash_hex
from scripts.gen_keys import generate_keypair
from scripts.robustness import run_robustness_benchmark


def _textured_rgb(seed: int = 23, width: int = 512, height: int = 512) -> np.ndarray:
    rng = np.random.default_rng(seed)
    arr = rng.integers(35, 220, size=(height, width, 3), dtype=np.uint8)
    cv2.rectangle(arr, (60, 60), (210, 210), (220, 50, 50), -1)
    cv2.circle(arr, (360, 280), 80, (40, 180, 110), -1)
    return arr


def _make_protected_sample(tmp_path: Path, ttl_days: int = 365, created_at: datetime | None = None):
    orig_path = tmp_path / "orig.png"
    wm_path = tmp_path / "wm.png"
    final_path = tmp_path / "protected.png"
    Image.fromarray(_textured_rgb()).save(orig_path, format="PNG")

    signer = PolicySigner()
    registry = PolicyRegistry(tmp_path / "policy_registry.db")
    policy_id = "pol_unit_001"
    wm_id = derive_watermark_id(policy_id)

    embed_watermark_id(orig_path, watermark_id=wm_id, output_path=wm_path)
    fp = compute_phash_hex(wm_path)
    policy = create_policy(
        fingerprint=fp,
        key_id=signer.key_id,
        policy_id=policy_id,
        ttl_days=ttl_days,
        created_at=created_at,
    )
    bundle = signer.sign(policy.to_dict())
    registry.register(bundle.payload, bundle.signature, wm_id, signer.public_key_pem)
    embed_manifest(wm_path, bundle.to_dict(), output_path=final_path)
    return final_path, orig_path, signer, registry, bundle, wm_id


def test_canonical_json_and_tamper_and_wrong_key_fail(tmp_path: Path) -> None:
    final_path, _, signer, registry, bundle, _ = _make_protected_sample(tmp_path)

    # Canonical JSON is sorted with no whitespace
    raw_canon = canonical_json(bundle.payload).decode("utf-8")
    assert " " not in raw_canon.replace("notAllowed", "")
    assert verify_policy_signature(bundle.payload, bundle.signature, signer.public_key) is True

    # Valid manifest verifies as valid
    ok = verify_image(final_path, registry=registry, public_keys=[signer.public_key])
    assert ok.status == "valid"
    assert ok.method == "manifest"
    assert ok.confidence == 1.0

    # Tamper 1 field/byte inside embedded manifest -> MUST fail as invalid
    tampered_path = tmp_path / "tampered.png"
    tampered_payload = json.loads(json.dumps(bundle.payload))
    tampered_payload["policy"]["ai_editing"] = "allowed"
    assert verify_policy_signature(tampered_payload, bundle.signature, signer.public_key) is False

    embed_manifest(
        final_path,
        {"payload": tampered_payload, "signature": bundle.signature},
        output_path=tampered_path,
    )
    tampered_res = verify_image(tampered_path, registry=registry, public_keys=[signer.public_key])
    assert tampered_res.status == "invalid"
    assert tampered_res.method == "manifest"
    assert tampered_res.confidence == 0.0

    # Wrong public key -> MUST fail as invalid (isolate without registry key fallback)
    wrong_signer = PolicySigner()
    wrong_key_res = verify_image(final_path, registry=None, public_keys=[wrong_signer.public_key])
    assert wrong_key_res.status == "invalid"
    assert wrong_key_res.method == "manifest"
    registry.close()


def test_stripped_metadata_recovers_via_watermark_and_never_valid(tmp_path: Path) -> None:
    final_path, _, signer, registry, _, wm_id = _make_protected_sample(tmp_path)

    # Re-save without PNG tEXt chunk (strips SafeSnap-Policy manifest)
    stripped_path = tmp_path / "stripped.png"
    with Image.open(final_path) as img:
        Image.fromarray(np.asarray(img.convert("RGB"))).save(stripped_path, format="PNG")

    assert extract_manifest(stripped_path) is None
    decoded = decode_watermark_id(stripped_path)
    assert decoded.valid_crc is True
    assert decoded.watermark_id == wm_id

    res = verify_image(stripped_path, registry=registry, public_keys=[signer.public_key])
    assert res.status == "recovered"
    assert res.status != "valid"
    assert res.method == "watermark"
    assert res.policy_id == "pol_unit_001"
    registry.close()


def test_cropped_image_gives_probable_via_phash_and_expired_rejected(tmp_path: Path) -> None:
    final_path, _, signer, registry, _, _ = _make_protected_sample(tmp_path)

    # Crop 6% and resize slightly so DCT grid is disrupted -> falls back to pHash
    cropped_path = tmp_path / "cropped.png"
    with Image.open(final_path) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size
        cropped = rgb.crop((16, 16, w - 16, h - 16)).resize((460, 460), Image.Resampling.BILINEAR)
        cropped.save(cropped_path, format="PNG")

    res = verify_image(cropped_path, registry=registry, public_keys=[signer.public_key])
    assert res.status == "probable"
    assert res.method == "fingerprint"
    assert 0.0 < res.confidence <= 1.0
    registry.close()

    # Expired policy must return invalid
    exp_dir = tmp_path / "expired_case"
    exp_dir.mkdir()
    past = datetime.now(timezone.utc) - timedelta(days=400)
    exp_final, _, exp_signer, exp_reg, _, _ = _make_protected_sample(exp_dir, ttl_days=1, created_at=past)
    exp_res = verify_image(exp_final, registry=exp_reg, public_keys=[exp_signer.public_key])
    assert exp_res.status == "invalid"
    assert exp_reg.purge_expired() == 1
    exp_reg.close()


def test_registry_stores_no_photos_and_scripts_work(tmp_path: Path) -> None:
    _, _, _, registry, _, _ = _make_protected_sample(tmp_path)
    db_path = tmp_path / "policy_registry.db"
    registry.close()

    conn = sqlite3.connect(db_path)
    cols = {row[1] for row in conn.execute("PRAGMA table_info(policy_registry)").fetchall()}
    conn.close()
    assert cols == {
        "policy_id",
        "watermark_id",
        "fingerprint",
        "key_id",
        "public_key_pem",
        "policy_json",
        "signature",
        "created_at",
        "expires_at",
    }

    priv, pub = generate_keypair(tmp_path / "keys")
    assert priv.is_file() and pub.is_file()

    rows = run_robustness_benchmark()
    assert {r["condition"] for r in rows} == {"jpeg95", "jpeg85", "jpeg75", "resize50", "crop5", "screenshot"}
