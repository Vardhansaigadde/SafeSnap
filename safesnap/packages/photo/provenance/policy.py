"""Protection policy schema, canonical JSON serialization, and deterministic 32-bit IDs."""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta, timezone
import hashlib
import json
from typing import Any, Dict, Literal, Optional
import uuid

PolicyDecision = Literal["notAllowed", "allowed"]
POLICY_VERSION = "0.2"
DEFAULT_POLICY_TTL_DAYS = 365


@dataclass(frozen=True)
class PolicyFlags:
    """Machine-readable usage rules inside a SafeSnap protection policy."""

    ai_editing: PolicyDecision = "notAllowed"
    ai_training: PolicyDecision = "notAllowed"


@dataclass(frozen=True)
class ProtectionPolicy:
    """Signed 'do not edit/train' protection policy payload."""

    version: str = POLICY_VERSION
    policy_id: str = ""
    policy: PolicyFlags = field(default_factory=PolicyFlags)
    fingerprint: str = ""
    created: str = ""
    expires_at: str = ""
    key_id: str = "safesnap-local-ed25519-v1"

    def to_dict(self) -> Dict[str, Any]:
        """Convert to JSON-serializable dictionary matching the signed schema."""
        return {
            "version": self.version,
            "policy_id": self.policy_id,
            "policy": asdict(self.policy),
            "fingerprint": self.fingerprint,
            "created": self.created,
            "expires_at": self.expires_at,
            "key_id": self.key_id,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "ProtectionPolicy":
        """Reconstruct a ProtectionPolicy from a decoded dictionary."""
        if not isinstance(data, dict):
            raise ValueError("Policy payload must be a JSON object.")
        raw_policy = data.get("policy")
        if not isinstance(raw_policy, dict):
            raise ValueError("Policy payload must include a 'policy' object.")
        flags = PolicyFlags(
            ai_editing=str(raw_policy.get("ai_editing", "notAllowed")),  # type: ignore[arg-type]
            ai_training=str(raw_policy.get("ai_training", "notAllowed")),  # type: ignore[arg-type]
        )
        return cls(
            version=str(data.get("version", POLICY_VERSION)),
            policy_id=str(data.get("policy_id", "")),
            policy=flags,
            fingerprint=str(data.get("fingerprint", "")),
            created=str(data.get("created", "")),
            expires_at=str(data.get("expires_at", "")),
            key_id=str(data.get("key_id", "")),
        )


def format_utc_iso(dt: Optional[datetime] = None) -> str:
    """Format a UTC timestamp as ISO-8601 ``YYYY-MM-DDTHH:MM:SSZ``."""
    now = dt.astimezone(timezone.utc) if dt is not None else datetime.now(timezone.utc)
    return now.strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_utc_iso(value: str) -> datetime:
    """Parse an ISO-8601 UTC timestamp string into an aware datetime."""
    cleaned = (value or "").strip()
    if cleaned.endswith("Z"):
        cleaned = cleaned[:-1] + "+00:00"
    dt = datetime.fromisoformat(cleaned)
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def is_policy_expired(policy_dict: Dict[str, Any], now: Optional[datetime] = None) -> bool:
    """Return True if ``expires_at`` is missing, invalid, or in the past."""
    expires_raw = str(policy_dict.get("expires_at", "")).strip()
    if not expires_raw:
        return True
    try:
        expires_dt = parse_utc_iso(expires_raw)
    except ValueError:
        return True
    ref = now.astimezone(timezone.utc) if now is not None else datetime.now(timezone.utc)
    return expires_dt <= ref


def canonical_json(data: Dict[str, Any]) -> bytes:
    """Serialize dictionary to canonical UTF-8 JSON (sorted keys, no whitespace)."""
    return json.dumps(
        data,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")


def derive_watermark_id(policy_id: str) -> str:
    """Derive a deterministic 32-bit (8 hex chars) watermark ID from ``policy_id``."""
    cleaned = (policy_id or "").strip()
    if not cleaned:
        raise ValueError("policy_id must not be empty")
    return hashlib.sha256(cleaned.encode("utf-8")).hexdigest()[:8]


def create_policy(
    fingerprint: str,
    key_id: str,
    policy_id: Optional[str] = None,
    ai_editing: PolicyDecision = "notAllowed",
    ai_training: PolicyDecision = "notAllowed",
    ttl_days: int = DEFAULT_POLICY_TTL_DAYS,
    created_at: Optional[datetime] = None,
) -> ProtectionPolicy:
    """Create a new unsigned ProtectionPolicy with expiry."""
    now = created_at.astimezone(timezone.utc) if created_at is not None else datetime.now(timezone.utc)
    expires = now + timedelta(days=max(1, int(ttl_days)))
    pid = (policy_id or f"pol_{uuid.uuid4().hex[:12]}").strip()
    return ProtectionPolicy(
        version=POLICY_VERSION,
        policy_id=pid,
        policy=PolicyFlags(ai_editing=ai_editing, ai_training=ai_training),
        fingerprint=fingerprint.strip().lower(),
        created=format_utc_iso(now),
        expires_at=format_utc_iso(expires),
        key_id=key_id.strip() or "safesnap-local-ed25519-v1",
    )
