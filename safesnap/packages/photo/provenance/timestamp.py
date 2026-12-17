"""RFC 3161 trusted timestamping with a labelled Ed25519 server fallback."""
import base64
from dataclasses import dataclass
from datetime import datetime, timezone
import os
from pathlib import Path
from typing import Optional, Tuple, Union

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)
import httpx

RFC3161_LABEL = "rfc3161 timestamp"
WEAK_FALLBACK_LABEL = "server timestamp (weak evidence)"
DEFAULT_PUBLIC_TSA_URL = "https://freetsa.org/tsr"


@dataclass
class SignedTimestamp:
    """Provenance timestamp result with explicit trust label."""

    time: str
    signature: str
    label: str = WEAK_FALLBACK_LABEL
    authority: str = "local-ed25519"
    is_rfc3161: bool = False


def _canonical_message(sha256_hex: str, time_iso: str) -> bytes:
    return f"safesnap-ts:v1:{sha256_hex.lower()}:{time_iso}".encode("utf-8")


def format_utc_iso(dt: Optional[datetime] = None) -> str:
    """Format a UTC datetime as ``YYYY-MM-DDTHH:MM:SSZ``."""
    now = dt.astimezone(timezone.utc) if dt is not None else datetime.now(timezone.utc)
    return now.strftime("%Y-%m-%dT%H:%M:%SZ")


def _der_len(length: int) -> bytes:
    if length < 0x80:
        return bytes([length])
    encoded = length.to_bytes((length.bit_length() + 7) // 8, "big")
    return bytes([0x80 | len(encoded)]) + encoded


def _der_tlv(tag: int, value: bytes) -> bytes:
    return bytes([tag]) + _der_len(len(value)) + value


def build_rfc3161_request(sha256_hex: str, cert_req: bool = True) -> bytes:
    """Build a DER-encoded RFC 3161 TimeStampReq for a SHA-256 hex digest."""
    digest = bytes.fromhex(sha256_hex)
    if len(digest) != 32:
        raise ValueError("SHA-256 hex digest must represent 32 bytes")

    sha256_oid = _der_tlv(0x06, bytes.fromhex("608648016503040201"))
    alg_id = _der_tlv(0x30, sha256_oid + _der_tlv(0x05, b""))
    message_imprint = _der_tlv(0x30, alg_id + _der_tlv(0x04, digest))
    version = _der_tlv(0x02, b"\x01")
    cert_req_der = _der_tlv(0x01, b"\xff" if cert_req else b"\x00")
    return _der_tlv(0x30, version + message_imprint + cert_req_der)


def _read_tlv(data: bytes, offset: int = 0) -> Tuple[int, bytes, int]:
    if offset >= len(data):
        raise ValueError("Unexpected end of DER data")
    tag = data[offset]
    offset += 1
    first_len = data[offset]
    offset += 1
    if first_len < 0x80:
        length = first_len
    else:
        num_bytes = first_len & 0x7F
        if num_bytes == 0 or offset + num_bytes > len(data):
            raise ValueError("Invalid DER length")
        length = int.from_bytes(data[offset : offset + num_bytes], "big")
        offset += num_bytes
    end = offset + length
    if end > len(data):
        raise ValueError("Truncated DER element")
    return tag, data[offset:end], end


def _parse_rfc3161_status(response_der: bytes) -> Tuple[int, bool]:
    """Return (PKIStatus, has_timestamp_token) from a DER-encoded TimeStampResp."""
    tag, seq_body, _ = _read_tlv(response_der, 0)
    if tag != 0x30:
        raise ValueError("Expected SEQUENCE in TimeStampResp")
    status_tag, status_seq, next_off = _read_tlv(seq_body, 0)
    if status_tag != 0x30:
        raise ValueError("Expected PKIStatusInfo SEQUENCE")
    int_tag, int_val, _ = _read_tlv(status_seq, 0)
    if int_tag != 0x02:
        raise ValueError("Expected INTEGER PKIStatus")
    pki_status = int.from_bytes(int_val, "big")
    has_token = next_off < len(seq_body)
    return pki_status, has_token


def request_rfc3161_timestamp(
    sha256_hex: str,
    tsa_url: str,
    timeout_seconds: float = 3.0,
) -> Optional[SignedTimestamp]:
    """Submit a SHA-256 digest to an RFC 3161 TSA; return SignedTimestamp or None on failure."""
    url = tsa_url.strip()
    if not url:
        return None
    try:
        tsq_der = build_rfc3161_request(sha256_hex)
        resp = httpx.post(
            url,
            content=tsq_der,
            headers={"Content-Type": "application/timestamp-query"},
            timeout=timeout_seconds,
        )
        resp.raise_for_status()
        pki_status, has_token = _parse_rfc3161_status(resp.content)
        if pki_status in (0, 1) and has_token:
            token_b64 = base64.b64encode(resp.content).decode("ascii")
            return SignedTimestamp(
                time=format_utc_iso(),
                signature=token_b64,
                label=RFC3161_LABEL,
                authority=url,
                is_rfc3161=True,
            )
    except Exception:
        return None
    return None


class TimestampSigner:
    """RFC 3161-first timestamping authority with labelled Ed25519 fallback."""

    def __init__(
        self,
        private_key: Optional[Ed25519PrivateKey] = None,
        tsa_url: str = DEFAULT_PUBLIC_TSA_URL,
        tsa_timeout_seconds: float = 3.0,
    ) -> None:
        self._private_key = private_key or Ed25519PrivateKey.generate()
        self._public_key = self._private_key.public_key()
        self.tsa_url = tsa_url.strip()
        self.tsa_timeout_seconds = tsa_timeout_seconds

    @classmethod
    def from_pem_file(
        cls,
        key_path: Union[str, Path],
        tsa_url: str = DEFAULT_PUBLIC_TSA_URL,
    ) -> "TimestampSigner":
        pem_bytes = Path(key_path).read_bytes()
        key = serialization.load_pem_private_key(pem_bytes, password=None)
        if not isinstance(key, Ed25519PrivateKey):
            raise TypeError("Expected an Ed25519 private key")
        return cls(private_key=key, tsa_url=tsa_url)

    @classmethod
    def from_env_or_ephemeral(cls, tsa_url: Optional[str] = None) -> "TimestampSigner":
        resolved_tsa = (
            tsa_url
            if tsa_url is not None
            else os.environ.get("RFC3161_TSA_URL", DEFAULT_PUBLIC_TSA_URL)
        )
        key_path = os.environ.get("SAFESNAP_SIGNING_KEY_PATH", "").strip()
        if key_path and Path(key_path).is_file():
            return cls.from_pem_file(key_path, tsa_url=resolved_tsa)
        return cls(tsa_url=resolved_tsa)

    @property
    def public_key_pem(self) -> bytes:
        return self._public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )

    def sign_hash_server_only(
        self,
        sha256_hex: str,
        at_time: Optional[datetime] = None,
    ) -> SignedTimestamp:
        """Issue a labelled local Ed25519 server timestamp (weak evidence)."""
        time_iso = format_utc_iso(at_time)
        sig_bytes = self._private_key.sign(_canonical_message(sha256_hex, time_iso))
        return SignedTimestamp(
            time=time_iso,
            signature=base64.b64encode(sig_bytes).decode("ascii"),
            label=WEAK_FALLBACK_LABEL,
            authority="local-ed25519",
            is_rfc3161=False,
        )

    def sign_hash(
        self,
        sha256_hex: str,
        at_time: Optional[datetime] = None,
    ) -> SignedTimestamp:
        """Try public RFC 3161 authority first; fall back to labelled Ed25519 signature."""
        if self.tsa_url and at_time is None:
            rfc_ts = request_rfc3161_timestamp(
                sha256_hex=sha256_hex,
                tsa_url=self.tsa_url,
                timeout_seconds=self.tsa_timeout_seconds,
            )
            if rfc_ts is not None:
                return rfc_ts
        return self.sign_hash_server_only(sha256_hex=sha256_hex, at_time=at_time)

    def verify(self, sha256_hex: str, time_iso: str, signature_b64: str) -> bool:
        return verify_timestamp_signature(
            sha256_hex=sha256_hex,
            time_iso=time_iso,
            signature_b64=signature_b64,
            public_key=self._public_key,
        )


def verify_timestamp_signature(
    sha256_hex: str,
    time_iso: str,
    signature_b64: str,
    public_key: Union[Ed25519PublicKey, bytes],
) -> bool:
    """Verify an Ed25519 server fallback timestamp signature."""
    pub = (
        serialization.load_pem_public_key(public_key)
        if isinstance(public_key, (bytes, bytearray))
        else public_key
    )
    if not isinstance(pub, Ed25519PublicKey):
        raise TypeError("Expected an Ed25519 public key")

    try:
        sig_bytes = base64.b64decode(signature_b64.encode("ascii"), validate=True)
        pub.verify(sig_bytes, _canonical_message(sha256_hex, time_iso))
        return True
    except (ValueError, InvalidSignature):
        return False
