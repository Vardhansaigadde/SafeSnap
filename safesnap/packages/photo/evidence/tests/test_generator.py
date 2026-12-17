"""Unit tests for packages.photo.evidence ReportLab PDF generator."""

from __future__ import annotations

import base64
import re
import sys
import zlib
from pathlib import Path

import pytest

SAFESNAP_ROOT = Path(__file__).resolve().parents[4]
if str(SAFESNAP_ROOT) not in sys.path:
    sys.path.insert(0, str(SAFESNAP_ROOT))

from packages.photo.evidence import EvidencePackError, build_evidence_pdf  # noqa: E402


SAMPLE_REPORT = {
    "job_id": "abc123",
    "hashes": {
        "original_sha256": "a" * 64,
        "protected_sha256": "b" * 64,
    },
    "timestamp": {
        "time": "2026-12-17T06:00:00Z",
        "signature": "ed25519:sample-signature-123",
    },
    "invisibility": {"psnr": 38.4, "ssim": 0.962},
    "tests": [
        {
            "condition": "raw",
            "model": "sd-inpaint",
            "prompt": "change the background to a beach",
            "edit_diff_ssim": 0.41,
            "clip_score": 0.19,
            "result": "pass",
        },
        {
            "condition": "jpeg75",
            "model": "sd-inpaint",
            "prompt": "change the background to a beach",
            "edit_diff_ssim": 0.78,
            "clip_score": 0.29,
            "result": "fail",
        },
    ],
    "grade": "Partial",
    "images": {"original_url": "", "protected_url": "", "diff_map_url": ""},
}


def _extract_pdf_text_streams(pdf_bytes: bytes) -> str:
    """Decode ReportLab ASCII85/FlateDecode PDF streams without extra deps."""
    chunks: list[str] = []
    for match in re.finditer(rb"stream\r?\n(.*?)endstream", pdf_bytes, re.DOTALL):
        decoded = match.group(1).strip()
        if decoded.endswith(b"~>"):
            try:
                decoded = base64.a85decode(decoded[:-2], adobe=False)
            except ValueError:
                pass
        try:
            decoded = zlib.decompress(decoded)
        except zlib.error:
            pass
        chunks.append(decoded.decode("latin1", errors="ignore"))
    return "\n".join(chunks)


def test_build_evidence_pdf_returns_valid_pdf_with_required_content(tmp_path: Path):
    out_file = tmp_path / "evidence_pack.pdf"
    pdf_bytes = build_evidence_pdf(
        SAMPLE_REPORT,
        finder_match={
            "match": True,
            "confidence": 0.91,
            "matched_original_id": "orig-99",
        },
        notes="Reported suspicious image shared on messaging app.",
        output_path=out_file,
    )

    assert pdf_bytes.startswith(b"%PDF-")
    assert out_file.exists()
    assert out_file.read_bytes() == pdf_bytes

    text = _extract_pdf_text_streams(pdf_bytes)
    assert "abc123" in text
    assert "a" * 64 in text
    assert "2026-12-17T06:00:00Z" in text
    assert "1930" in text
    assert "cybercrime.gov.in" in text
    assert "evidence, not legal proof" in text
    assert "orig-99" in text

    lower = text.lower()
    assert "prevents deepfakes" not in lower
    assert "100% safe" not in lower
    assert "unbreakable" not in lower


def test_build_evidence_pdf_validates_required_fields():
    with pytest.raises(EvidencePackError, match="job_id"):
        build_evidence_pdf({"hashes": {"original_sha256": "abc"}})

    with pytest.raises(EvidencePackError, match="original_sha256"):
        build_evidence_pdf({"job_id": "j1", "hashes": {}})
