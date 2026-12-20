"""End-to-end integration tests for /api/health, /api/photo/*, and /api/scam/*."""
from io import BytesIO
from pathlib import Path
import time

import cv2
from fastapi.testclient import TestClient
import httpx
import numpy as np
from PIL import Image

from apps.api.config import Settings
from apps.api.main import create_app
from packages.photo.provenance.timestamp import WEAK_FALLBACK_LABEL
from packages.photo.provenance.watermark import extract_watermark


def _textured_image_bytes(size=(900, 600), seed: int = 17, fmt: str = "JPEG") -> bytes:
    rng = np.random.default_rng(seed)
    arr = rng.integers(30, 220, size=(size[1], size[0], 3), dtype=np.uint8)
    cv2.rectangle(arr, (80, 80), (260, 240), (220, 40, 40), -1)
    cv2.circle(arr, (540, 300), 90, (30, 180, 90), -1)
    img = Image.fromarray(arr, mode="RGB")
    buf = BytesIO()
    if fmt == "JPEG":
        exif = Image.Exif()
        exif[0x8825] = {1: "N", 2: (17.0, 23.0, 0.0)}
        img.save(buf, format="JPEG", quality=92, exif=exif.tobytes())
    else:
        img.save(buf, format="PNG")
    return buf.getvalue()


def test_photo_flow_mock_and_stateless_finder_and_cleanup(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setattr(httpx, "post", lambda *a, **kw: (_ for _ in ()).throw(httpx.ConnectError("offline")))

    settings = Settings(
        data_dir=tmp_path / "runtime",
        use_mock_worker=True,
        upload_ttl_seconds=0.35,
        mock_delay_seconds=0.0,
        max_upload_mb=2,
    )
    app = create_app(settings=settings)

    with TestClient(app) as client:
        # 1. Health endpoint
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["ok"] is True

        # 2. Protect upload
        orig_bytes = _textured_image_bytes(size=(960, 640), seed=17, fmt="JPEG")
        protect_resp = client.post(
            "/api/photo/protect",
            files={"file": ("photo.jpg", orig_bytes, "image/jpeg")},
        )
        assert protect_resp.status_code == 200
        job_id = protect_resp.json()["job_id"]
        assert protect_resp.json()["status"] == "queued"

        # Raw upload deleted immediately
        assert list((settings.data_dir / "uploads").glob("*")) == []

        # 3. Jobs and dedicated Report endpoints
        job_resp = client.get(f"/api/photo/jobs/{job_id}")
        assert job_resp.status_code == 200
        assert job_resp.json()["status"] == "done"

        report_resp = client.get(f"/api/photo/report/{job_id}")
        assert report_resp.status_code == 200
        report = report_resp.json()
        assert report["worker_mode"] == "mock"
        assert report["timestamp"]["label"] == WEAK_FALLBACK_LABEL
        assert len(report["hashes"]["original_sha256"]) == 64
        assert len(report["hashes"]["protected_sha256"]) == 64
        assert report["policy_id"] == f"pol_{job_id}"
        assert report["policy"]["policy"]["ai_editing"] == "notAllowed"
        assert len(report["robustness"]) >= 5

        # 4. Verify watermark is present in final PNG and /api/photo/verify + /api/photo/edit work
        prot_art = client.get(report["images"]["protected_url"])
        assert prot_art.status_code == 200
        with Image.open(BytesIO(prot_art.content)) as prot_img:
            wm = extract_watermark(prot_img)
            assert wm.valid_crc is True

        verify_valid = client.post(
            "/api/photo/verify",
            files={"file": ("protected.png", prot_art.content, "image/png")},
        )
        assert verify_valid.status_code == 200
        assert verify_valid.json()["status"] == "valid"
        assert verify_valid.json()["method"] == "manifest"
        assert verify_valid.json()["policy_id"] == f"pol_{job_id}"

        # Compliant editor gate refuses protected image with EDIT_RESTRICTED
        gate_refuse = client.post(
            "/api/photo/edit",
            files={"file": ("protected.png", prot_art.content, "image/png")},
            data={"prompt": "change the background to a beach"},
        )
        assert gate_refuse.status_code == 403
        assert gate_refuse.json()["error"] == "EDIT_RESTRICTED"
        assert gate_refuse.json()["policy_id"] == f"pol_{job_id}"

        # Stripped metadata -> verify returns recovered (watermark), NOT valid
        stripped_buf = BytesIO()
        with Image.open(BytesIO(prot_art.content)) as prot_img:
            Image.fromarray(np.asarray(prot_img.convert("RGB"))).save(stripped_buf, format="PNG")
        verify_rec = client.post(
            "/api/photo/verify",
            files={"file": ("stripped.png", stripped_buf.getvalue(), "image/png")},
        )
        assert verify_rec.status_code == 200
        assert verify_rec.json()["status"] == "recovered"
        assert verify_rec.json()["method"] == "watermark"

        # Unprotected unrelated image -> edit gate allows and returns edited image URL
        unrelated = _textured_image_bytes(size=(512, 512), seed=99, fmt="PNG")
        gate_ok = client.post(
            "/api/photo/edit",
            files={"file": ("clean.png", unrelated, "image/png")},
            data={"prompt": "change the background to a beach"},
        )
        assert gate_ok.status_code == 200
        gate_data = gate_ok.json()
        assert gate_data["allowed"] is True
        assert gate_data["prompt"] == "change the background to a beach"
        assert gate_data["edited_image_url"].startswith("/api/photo/artifacts/edits/")
        edited_art = client.get(gate_data["edited_image_url"])
        assert edited_art.status_code == 200
        assert edited_art.content != unrelated

        # 5. Stateless Source Finder with BOTH suspicious + original
        finder_resp = client.post(
            "/api/photo/finder",
            files={
                "suspicious": ("suspicious.png", prot_art.content, "image/png"),
                "original": ("original.jpg", orig_bytes, "image/jpeg"),
            },
        )
        assert finder_resp.status_code == 200
        finder_data = finder_resp.json()
        assert finder_data["match"] is True
        assert finder_data["confidence"] >= 0.45
        assert finder_data["diff_map_url"].startswith("/api/photo/artifacts/finder/")

        # 6. Evidence PDF
        ev_resp = client.post("/api/photo/evidence", json={"job_id": job_id})
        assert ev_resp.status_code == 200
        assert ev_resp.headers["content-type"] == "application/pdf"
        assert ev_resp.content.startswith(b"%PDF-1.4")

        # 7. Confirm timed deletion removes job artifacts after upload_ttl_seconds
        time.sleep(0.55)
        assert not (settings.data_dir / "artifacts" / job_id).exists()


def test_photo_flow_real_modal_worker_and_fallback(tmp_path: Path, monkeypatch) -> None:
    settings = Settings(
        data_dir=tmp_path / "runtime_modal",
        use_mock_worker=False,
        modal_worker_url="https://modal.example.local/protect",
        upload_ttl_seconds=5.0,
        mock_delay_seconds=0.0,
    )
    app = create_app(settings=settings)

    def _fake_post(url, *args, **kwargs):
        if "modal.example.local" in str(url):
            # Return valid PNG bytes from simulated Modal GPU endpoint
            buf = BytesIO()
            Image.new("RGB", (768, 512), color=(110, 140, 180)).save(buf, format="PNG")

            class _ModalResp:
                status_code = 200
                headers = {"content-type": "image/png"}
                content = buf.getvalue()

                def raise_for_status(self) -> None:
                    return None

            return _ModalResp()
        raise httpx.ConnectError("tsa offline")

    monkeypatch.setattr(httpx, "post", _fake_post)

    with TestClient(app) as client:
        orig_bytes = _textured_image_bytes(size=(768, 512), seed=4, fmt="PNG")
        resp = client.post(
            "/api/photo/protect",
            files={"file": ("sample.png", orig_bytes, "image/png")},
        )
        assert resp.status_code == 200
        job_id = resp.json()["job_id"]
        report = client.get(f"/api/photo/report/{job_id}").json()
        assert report["worker_mode"] == "modal"


def test_scam_ocr_transcribe_analyze_and_error_format(tmp_path: Path) -> None:
    settings = Settings(
        data_dir=tmp_path / "runtime_scam",
        use_mock_worker=True,
        max_upload_mb=1,
        upload_ttl_seconds=0.0,
    )
    app = create_app(settings=settings)

    with TestClient(app) as client:
        # OCR -> Analyze flow
        buf = BytesIO()
        Image.new("RGB", (300, 120), color=(255, 255, 255)).save(buf, format="PNG")
        ocr_resp = client.post(
            "/api/scam/ocr",
            files={"file": ("shot.png", buf.getvalue(), "image/png")},
            data={"language": "en"},
        )
        assert ocr_resp.status_code == 200
        ocr_text = ocr_resp.json()["text"]

        analyze_ocr = client.post(
            "/api/scam/analyze",
            json={"text": ocr_text, "language": "en", "source": "ocr"},
        )
        assert analyze_ocr.status_code == 200
        assert analyze_ocr.json()["pressure_score"] >= 35
        assert analyze_ocr.json()["risk_level"] in ("medium", "high")

        # Transcribe -> Analyze flow
        stt_resp = client.post(
            "/api/scam/transcribe",
            files={"file": ("call.wav", b"RIFF\x24\x00\x00\x00WAVEfmt ", "audio/wav")},
            data={"language": "en"},
        )
        assert stt_resp.status_code == 200
        stt_text = stt_resp.json()["text"]

        analyze_stt = client.post(
            "/api/scam/analyze",
            json={"text": stt_text, "language": "en", "source": "stt"},
        )
        assert analyze_stt.status_code == 200
        stt_data = analyze_stt.json()
        assert stt_data["category"] == "digital_arrest"
        assert stt_data["risk_level"] == "high"
        assert stt_data["flagged"] is True
        assert stt_data["matched_playbooks"][0]["id"] == "digital_arrest"
        assert len(stt_data["tactics"]) >= 1
        assert len(stt_data["report_routes"]) == 3

        # YAML playbook (upi_qr) + already_paid prioritization
        analyze_upi = client.post(
            "/api/scam/analyze",
            json={
                "text": "OLX buyer: scan QR to receive Rs 4000 and enter UPI PIN to receive refund.",
                "already_paid": True,
            },
        )
        assert analyze_upi.status_code == 200
        upi_data = analyze_upi.json()
        assert upi_data["category"] == "upi_qr"
        assert upi_data["already_paid"] is True
        assert upi_data["pressure_score"] >= 88
        assert "1930" in upi_data["actions"][0]

        # Unified {error, message} format for 404, 415, 413, 422
        missing = client.get("/api/photo/jobs/does-not-exist")
        assert missing.status_code == 404
        assert set(missing.json().keys()) == {"error", "message"}

        bad_type = client.post(
            "/api/photo/protect",
            files={"file": ("notes.txt", b"hello", "text/plain")},
        )
        assert bad_type.status_code == 415
        assert set(bad_type.json().keys()) == {"error", "message"}

        oversized = client.post(
            "/api/photo/protect",
            files={"file": ("huge.png", b"x" * (1024 * 1024 + 10), "image/png")},
        )
        assert oversized.status_code == 413
        assert oversized.json()["error"] == "file_too_large"

        invalid_body = client.post("/api/scam/analyze", json={"text": ""})
        assert invalid_body.status_code == 422
        assert invalid_body.json()["error"] == "validation_error"
