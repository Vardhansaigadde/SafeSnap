"""SafeSnap photo provenance package: hashing, watermark, timestamp, and v0.2 policy layer."""
from packages.photo.provenance.manifest_embed import (
    MANIFEST_CHUNK_KEY,
    embed_manifest,
    extract_manifest,
    extract_manifest_raw,
)
from packages.photo.provenance.policy import (
    DEFAULT_POLICY_TTL_DAYS,
    POLICY_VERSION,
    PolicyFlags,
    ProtectionPolicy,
    canonical_json,
    create_policy,
    derive_watermark_id,
    is_policy_expired,
)
from packages.photo.provenance.registry import PolicyRecord, PolicyRegistry
from packages.photo.provenance.signing import (
    DEFAULT_POLICY_KEY_ID,
    PolicySigner,
    SignedPolicyBundle,
    export_public_key_pem,
    load_private_key_from_path,
    load_public_key_from_path,
    load_public_key_pem,
    sign_policy,
    verify_policy_signature,
)
from packages.photo.provenance.timestamp import (
    WEAK_FALLBACK_LABEL,
    SignedTimestamp,
    TimestampSigner,
    build_rfc3161_request,
    request_rfc3161_timestamp,
    verify_timestamp_signature,
)
from packages.photo.provenance.verify import VerifyResult, verify_image
from packages.photo.provenance.watermark import (
    WatermarkExtractionResult,
    WatermarkRobustnessEntry,
    compute_invisibility_metrics,
    embed_watermark,
    evaluate_watermark_robustness,
    extract_watermark,
)
from packages.photo.provenance.watermark_id import (
    WatermarkIdResult,
    decode_watermark_id,
    embed_watermark_id,
)

__all__ = [
    "DEFAULT_POLICY_KEY_ID",
    "DEFAULT_POLICY_TTL_DAYS",
    "MANIFEST_CHUNK_KEY",
    "POLICY_VERSION",
    "PolicyFlags",
    "PolicyRecord",
    "PolicyRegistry",
    "PolicySigner",
    "ProtectionPolicy",
    "SignedPolicyBundle",
    "SignedTimestamp",
    "TimestampSigner",
    "VerifyResult",
    "WEAK_FALLBACK_LABEL",
    "WatermarkExtractionResult",
    "WatermarkIdResult",
    "WatermarkRobustnessEntry",
    "build_rfc3161_request",
    "canonical_json",
    "compute_invisibility_metrics",
    "create_policy",
    "decode_watermark_id",
    "derive_watermark_id",
    "embed_manifest",
    "embed_watermark",
    "embed_watermark_id",
    "evaluate_watermark_robustness",
    "export_public_key_pem",
    "extract_manifest",
    "extract_manifest_raw",
    "extract_watermark",
    "is_policy_expired",
    "load_private_key_from_path",
    "load_public_key_from_path",
    "load_public_key_pem",
    "request_rfc3161_timestamp",
    "sign_policy",
    "verify_image",
    "verify_policy_signature",
    "verify_timestamp_signature",
]
