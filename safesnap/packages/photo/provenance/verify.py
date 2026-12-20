"""Multi-layer policy verification: manifest -> 32-bit watermark ID -> pHash fingerprint."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Iterable, Optional, Union

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from PIL import Image

from packages.photo.provenance.manifest_embed import extract_manifest, extract_manifest_raw
from packages.photo.provenance.policy import is_policy_expired
from packages.photo.provenance.registry import PolicyRecord, PolicyRegistry
from packages.photo.provenance.signing import SignedPolicyBundle, verify_policy_signature
from packages.photo.provenance.watermark_id import decode_watermark_id
from packages.photo.sourcefinder.phash import compute_phash_hex


@dataclass(frozen=True)
class VerifyResult:
    """Result returned by the v0.2 policy verifier."""

    status: str  # valid | recovered | probable | invalid | not_found
    method: str  # manifest | watermark | fingerprint | none
    confidence: float
    policy: Dict[str, Any]
    policy_id: str
    notes: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "status": self.status,
            "method": self.method,
            "confidence": self.confidence,
            "policy": self.policy,
            "policy_id": self.policy_id,
            "notes": self.notes,
        }


def _candidate_public_keys(
    key_id: str,
    policy_id: str,
    registry: Optional[PolicyRegistry],
    public_keys: Optional[Iterable[Union[Ed25519PublicKey, bytes, str]]],
) -> list[Union[Ed25519PublicKey, bytes, str]]:
    candidates: list[Union[Ed25519PublicKey, bytes, str]] = []
    if public_keys is not None:
        candidates.extend(public_keys)
    if registry is not None:
        if policy_id:
            rec = registry.get_by_policy_id(policy_id, include_expired=True)
            if rec is not None and rec.public_key_pem:
                candidates.append(rec.public_key_pem)
        if key_id:
            candidates.extend(registry.list_public_keys(key_id))
    return candidates


def _verify_manifest_layer(
    image_source: Union[str, Path, Image.Image],
    registry: Optional[PolicyRegistry],
    public_keys: Optional[Iterable[Union[Ed25519PublicKey, bytes, str]]],
) -> Optional[VerifyResult]:
    raw_chunk = extract_manifest_raw(image_source)
    if raw_chunk is None:
        return None

    try:
        manifest_dict = extract_manifest(image_source)
        assert manifest_dict is not None
        bundle = SignedPolicyBundle.from_dict(manifest_dict)
    except Exception as exc:
        return VerifyResult(
            status="invalid",
            method="manifest",
            confidence=0.0,
            policy={},
            policy_id="",
            notes=f"Embedded policy manifest is malformed or tampered: {exc}",
        )

    payload = bundle.payload
    policy_id = str(payload.get("policy_id", ""))
    key_id = str(payload.get("key_id", ""))

    if is_policy_expired(payload):
        return VerifyResult(
            status="invalid",
            method="manifest",
            confidence=0.0,
            policy=payload,
            policy_id=policy_id,
            notes="Embedded policy manifest has expired or has an invalid expiry.",
        )

    candidates = _candidate_public_keys(key_id, policy_id, registry, public_keys)
    if not candidates:
        return VerifyResult(
            status="invalid",
            method="manifest",
            confidence=0.0,
            policy=payload,
            policy_id=policy_id,
            notes=f"No trusted public key found for key_id '{key_id}'.",
        )

    sig_valid = any(
        verify_policy_signature(payload, bundle.signature, key) for key in candidates
    )
    if not sig_valid:
        return VerifyResult(
            status="invalid",
            method="manifest",
            confidence=0.0,
            policy=payload,
            policy_id=policy_id,
            notes="Manifest Ed25519 signature verification failed (tampered policy or wrong key).",
        )

    return VerifyResult(
        status="valid",
        method="manifest",
        confidence=1.0,
        policy=payload,
        policy_id=policy_id,
        notes="Embedded manifest Ed25519 signature verified.",
    )


def _verify_stored_record(
    record: PolicyRecord,
    trusted_public_keys: Optional[Iterable[Union[Ed25519PublicKey, bytes, str]]],
) -> bool:
    keys: list[Union[Ed25519PublicKey, bytes, str]] = (
        list(trusted_public_keys) if trusted_public_keys is not None else [record.public_key_pem]
    )
    return any(verify_policy_signature(record.policy, record.signature, k) for k in keys)


def _decode_watermark_with_scale_retries(
    image_source: Union[str, Path, Image.Image],
) -> Any:
    """Try decoding 32-bit DCT watermark directly, at 2x scale (50% resize), and at 512x512."""
    wm = decode_watermark_id(image_source)
    if wm.valid_crc:
        return wm

    if isinstance(image_source, Image.Image):
        w, h = image_source.size
    else:
        with Image.open(image_source) as img:
            w, h = img.size

    candidates = []
    if w > 0 and h > 0:
        candidates.append((w * 2, h * 2))
        if (w, h) != (512, 512):
            candidates.append((512, 512))

    for ref_size in candidates:
        retry = decode_watermark_id(image_source, reference_size=ref_size)
        if retry.valid_crc:
            return retry
        if retry.confidence > wm.confidence:
            wm = retry
    return wm


def verify_image(
    image_source: Union[str, Path, Image.Image],
    registry: Optional[PolicyRegistry] = None,
    public_keys: Optional[Iterable[Union[Ed25519PublicKey, bytes, str]]] = None,
    max_phash_distance: int = 10,
    enable_fingerprint_fallback: bool = True,
) -> VerifyResult:
    """Verify protection policy using manifest -> 32-bit watermark -> pHash fingerprint."""
    manifest_res = _verify_manifest_layer(image_source, registry=registry, public_keys=public_keys)
    if manifest_res is not None:
        return manifest_res

    if registry is None:
        return VerifyResult(
            status="not_found",
            method="none",
            confidence=0.0,
            policy={},
            policy_id="",
            notes="No embedded manifest found and no policy registry available for fallback lookup.",
        )

    # Layer 2: 32-bit DCT watermark ID lookup (metadata stripped / JPEG / 50% resize)
    wm = _decode_watermark_with_scale_retries(image_source)
    if wm.valid_crc and wm.watermark_id:
        record = registry.get_by_watermark_id(wm.watermark_id, include_expired=True)
        if record is not None:
            if record.is_expired or not _verify_stored_record(record, public_keys):
                return VerifyResult(
                    status="invalid",
                    method="watermark",
                    confidence=0.0,
                    policy=record.policy,
                    policy_id=record.policy_id,
                    notes="Recovered policy record is expired or failed signature verification.",
                )
            return VerifyResult(
                status="recovered",
                method="watermark",
                confidence=round(float(wm.confidence), 4),
                policy=record.policy,
                policy_id=record.policy_id,
                notes="Metadata was stripped; policy recovered via 32-bit DCT watermark ID.",
            )

    # Layer 3: 64-bit pHash fingerprint lookup (when watermark destroyed; configurable)
    if enable_fingerprint_fallback:
        phash_hex = compute_phash_hex(image_source)
        fp_match = registry.find_by_fingerprint(
            phash_hex, max_distance=max_phash_distance, include_expired=False
        )
        if fp_match is not None:
            record, dist = fp_match
            if not _verify_stored_record(record, public_keys):
                return VerifyResult(
                    status="invalid",
                    method="fingerprint",
                    confidence=0.0,
                    policy=record.policy,
                    policy_id=record.policy_id,
                    notes="Matched fingerprint policy failed signature verification.",
                )
            # Fingerprint-only match always reports lower confidence than manifest/watermark.
            confidence = round(max(0.1, (1.0 - (dist / 64.0)) * 0.85), 4)
            return VerifyResult(
                status="probable",
                method="fingerprint",
                confidence=confidence,
                policy=record.policy,
                policy_id=record.policy_id,
                notes=f"Probable match via 64-bit pHash fingerprint (Hamming distance={dist}).",
            )

    return VerifyResult(
        status="not_found",
        method="none",
        confidence=0.0,
        policy={},
        policy_id="",
        notes="No embedded manifest, valid watermark ID, or matching fingerprint found.",
    )
