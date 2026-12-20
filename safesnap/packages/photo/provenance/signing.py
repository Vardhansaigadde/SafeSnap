"""Ed25519 policy signing & verification using the ``cryptography`` library."""
from __future__ import annotations

import base64
from dataclasses import dataclass
import os
from pathlib import Path
from typing import Any, Dict, Optional, Union

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)

from packages.photo.provenance.policy import canonical_json

DEFAULT_POLICY_KEY_ID = "safesnap-local-ed25519-v1"


@dataclass
class SignedPolicyBundle:
    """Signed protection policy envelope (payload + base64 Ed25519 signature)."""

    payload: Dict[str, Any]
    signature: str

    def to_dict(self) -> Dict[str, Any]:
        return {"payload": self.payload, "signature": self.signature}

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "SignedPolicyBundle":
        if not isinstance(data, dict):
            raise ValueError("Signed policy manifest must be a JSON object.")
        payload = data.get("payload")
        signature = data.get("signature")
        if not isinstance(payload, dict) or not isinstance(signature, str) or not signature.strip():
            raise ValueError("Signed policy manifest must contain 'payload' and 'signature'.")
        return cls(payload=payload, signature=signature.strip())


def load_private_key_from_path(key_path: Union[str, Path]) -> Ed25519PrivateKey:
    """Load an Ed25519 private key from a PEM file path."""
    pem_bytes = Path(key_path).read_bytes()
    key = serialization.load_pem_private_key(pem_bytes, password=None)
    if not isinstance(key, Ed25519PrivateKey):
        raise TypeError("Expected an Ed25519 private key")
    return key


def load_public_key_from_path(key_path: Union[str, Path]) -> Ed25519PublicKey:
    """Load an Ed25519 public key from a PEM file path."""
    pem_bytes = Path(key_path).read_bytes()
    key = serialization.load_pem_public_key(pem_bytes)
    if not isinstance(key, Ed25519PublicKey):
        raise TypeError("Expected an Ed25519 public key")
    return key


def load_public_key_pem(public_key_pem: Union[bytes, str]) -> Ed25519PublicKey:
    """Parse an Ed25519 public key from PEM bytes or string."""
    raw = public_key_pem.encode("utf-8") if isinstance(public_key_pem, str) else public_key_pem
    key = serialization.load_pem_public_key(raw)
    if not isinstance(key, Ed25519PublicKey):
        raise TypeError("Expected an Ed25519 public key")
    return key


def export_public_key_pem(public_key: Ed25519PublicKey) -> str:
    """Serialize an Ed25519 public key as UTF-8 PEM text."""
    return public_key.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("utf-8")


def sign_policy(policy_dict: Dict[str, Any], private_key: Ed25519PrivateKey) -> SignedPolicyBundle:
    """Sign canonical JSON of ``policy_dict`` using Ed25519."""
    digest_msg = canonical_json(policy_dict)
    sig_bytes = private_key.sign(digest_msg)
    sig_b64 = base64.b64encode(sig_bytes).decode("ascii")
    return SignedPolicyBundle(payload=policy_dict, signature=sig_b64)


def verify_policy_signature(
    policy_dict: Dict[str, Any],
    signature_b64: str,
    public_key: Union[Ed25519PublicKey, bytes, str],
) -> bool:
    """Verify Ed25519 signature over canonical JSON of ``policy_dict``."""
    try:
        pub = (
            load_public_key_pem(public_key)
            if isinstance(public_key, (bytes, str))
            else public_key
        )
        sig_bytes = base64.b64decode(signature_b64.encode("ascii"), validate=True)
        pub.verify(sig_bytes, canonical_json(policy_dict))
        return True
    except (ValueError, TypeError, InvalidSignature):
        return False


class PolicySigner:
    """Manages Ed25519 policy signing keys loaded from environment paths."""

    def __init__(
        self,
        private_key: Optional[Ed25519PrivateKey] = None,
        public_key: Optional[Ed25519PublicKey] = None,
        key_id: str = DEFAULT_POLICY_KEY_ID,
    ) -> None:
        if private_key is None and public_key is None:
            private_key = Ed25519PrivateKey.generate()
        self._private_key = private_key
        self._public_key = public_key or (private_key.public_key() if private_key else None)
        if self._public_key is None:
            raise ValueError("PolicySigner requires at least a public or private Ed25519 key")
        self.key_id = key_id.strip() or DEFAULT_POLICY_KEY_ID

    @classmethod
    def from_env_or_ephemeral(cls) -> "PolicySigner":
        """Load signing keys from env paths, falling back to ephemeral in dev/test."""
        priv_path = os.environ.get("SAFESNAP_POLICY_PRIVATE_KEY_PATH", "").strip()
        pub_path = os.environ.get("SAFESNAP_POLICY_PUBLIC_KEY_PATH", "").strip()
        key_id = os.environ.get("SAFESNAP_POLICY_KEY_ID", DEFAULT_POLICY_KEY_ID).strip()

        private_key: Optional[Ed25519PrivateKey] = None
        public_key: Optional[Ed25519PublicKey] = None
        if priv_path and Path(priv_path).is_file():
            private_key = load_private_key_from_path(priv_path)
        if pub_path and Path(pub_path).is_file():
            public_key = load_public_key_from_path(pub_path)

        return cls(private_key=private_key, public_key=public_key, key_id=key_id)

    @property
    def public_key(self) -> Ed25519PublicKey:
        assert self._public_key is not None
        return self._public_key

    @property
    def public_key_pem(self) -> str:
        return export_public_key_pem(self.public_key)

    def sign(self, policy_dict: Dict[str, Any]) -> SignedPolicyBundle:
        if self._private_key is None:
            raise RuntimeError("Private key is not configured for signing.")
        return sign_policy(policy_dict, self._private_key)

    def verify(self, policy_dict: Dict[str, Any], signature_b64: str) -> bool:
        return verify_policy_signature(policy_dict, signature_b64, self.public_key)
