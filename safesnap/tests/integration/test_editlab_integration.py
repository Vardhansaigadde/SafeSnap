"""End-to-end integration tests for Photo Shield Edit Lab (/api/editlab/*)."""
from __future__ import annotations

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


def _rich_image_bytes(size=(640, 512), seed: int = 31, fmt: str = "PNG") -> bytes:
    rng = np.random.default_rng(seed)
    arr = rng.integers(35, 220, size=(size[1], size[0], 3), dtype=np.uint8)
    cv2.rectangle(arr, (60, 60), (240, 220), (220, 40, 40), -1)
    cv2.circle(arr, (440, 300), 85, (30, 185, 95), -1)
    cv2.putText(arr, "SAFESNAP", (120, 420), cv2.FONT_HERSHEY_SIMPLEX, 1.3, (255, 255, 255), 3)
    buf = BytesIO()
    Image.fromarray(arr, mode="RGB").save(buf, format=fmt)
    return buf.getvalue()


def _unrelated_image_bytes(size=(640, 512), seed: int = 999, fmt: str = "PNG") -> bytes:
    rng = np.random.default_rng(seed)
    arr = rng.integers(10, 95, size=(size[1], size[0], 3), dtype=np.uint8)
    for y in range(0, size[1], 64):
        cv2.line(arr, (0, y), (size[0], size[1] - y), (200, 220, 40), 5)
    cv2.ellipse(arr, (size[0] // 2, size[1] // 2), (210, 70), 35, 0, 360, (40, 120, 240), -1)
    buf = BytesIO()
    Image.fromarray(arr, mode="RGB").save(buf, format=fmt)
    return buf.getvalue()


def _protect_and_fetch(client: TestClient, img_bytes: bytes) -> tuple[bytes, bytes, dict]:
    resp = client.post(
        "/api/photo/protect",
        files={"file": ("photo.png", img_bytes, "image/png")},
    )
    assert resp.status_code == 200
    job_id = resp.json()["job_id"]

    report = None
    for _ in range(30):
        j = client.get(f"/api/photo/jobs/{job_id}").json()
        if j["status"] == "done":
            report = j["report"]
            break
        time.sleep(0.05)
    assert report is not None

    prot_bytes = client.get(report["images"]["protected_url"]).content
    orig_norm_bytes = client.get(report["images"]["original_url"]).content
    return prot_bytes, orig_norm_bytes, report


def test_editlab_protected_refuses_without_calling_editor_and_original_edits(
    tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(httpx, "post", lambda *a, **kw: (_ for _ in ()).throw(httpx.ConnectError("offline")))
    settings = Settings(
        data_dir=tmp_path / "runtime_editlab",
        use_mock_worker=True,
        upload_ttl_seconds=1.0,
        mock_delay_seconds=0.0,
        max_upload_mb=2,
    )
    app = create_app(settings=settings)

    with TestClient(app) as client:
        orig_bytes = _rich_image_bytes(seed=31)
        prot_bytes, _, _ = _protect_and_fetch(client, orig_bytes)

        # Spy on WorkerClient.edit_image to prove editor is NEVER called on protected images
        edit_calls: list[str] = []
        orig_edit_fn = app.state.container.worker_client.edit_image

        def _spy_edit(image_path, prompt, output_path):
            edit_calls.append(str(prompt))
            return orig_edit_fn(image_path, prompt, output_path)

        monkeypatch.setattr(app.state.container.worker_client, "edit_image", _spy_edit)

        # 1. Protected image -> detect returns protected, edit returns protected WITHOUT calling editor
        det_prot = client.post(
            "/api/editlab/detect",
            files={"image": ("protected.png", prot_bytes, "image/png")},
        )
        assert det_prot.status_code == 200
        assert det_prot.json()["status"] == "protected"
        assert det_prot.json()["method"] == "watermark"

        edit_prot = client.post(
            "/api/editlab/edit",
            files={"image": ("protected.png", prot_bytes, "image/png")},
            data={"prompt": "change the background to a beach"},
        )
        assert edit_prot.status_code == 200
        assert edit_prot.json()["status"] == "protected"
        assert edit_prot.json()["message"] == "Editing restricted. This photo is protected by its owner."
        assert len(edit_calls) == 0

        # 2. Random unprotected image -> detect returns original, edit calls editor & returns Demo result
        random_bytes = _unrelated_image_bytes(seed=999)
        det_orig = client.post(
            "/api/editlab/detect",
            files={"image": ("random.png", random_bytes, "image/png")},
        )
        assert det_orig.status_code == 200
        assert det_orig.json()["status"] == "original"
        assert det_orig.json()["method"] == "none"

        edit_orig = client.post(
            "/api/editlab/edit",
            files={"image": ("random.png", random_bytes, "image/png")},
            data={"prompt": "change the background to a beach"},
        )
        assert edit_orig.status_code == 200
        ed_json = edit_orig.json()
        assert ed_json["status"] == "edited"
        assert ed_json["is_mock"] is True
        assert ed_json["label"] == "Demo result"
        assert ed_json["image"].startswith("/api/photo/artifacts/edits/")
        assert len(edit_calls) == 1

        edited_resp = client.get(ed_json["image"])
        assert edited_resp.status_code == 200
        assert edited_resp.content != random_bytes

        # 3. Uploads folder cleaned up after processing
        assert list((settings.data_dir / "uploads").glob("*")) == []


def test_editlab_detects_jpeg90_and_50_percent_resized_protected_images(
    tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(httpx, "post", lambda *a, **kw: (_ for _ in ()).throw(httpx.ConnectError("offline")))
    settings = Settings(
        data_dir=tmp_path / "runtime_robust",
        use_mock_worker=True,
        upload_ttl_seconds=1.0,
        mock_delay_seconds=0.0,
    )
    app = create_app(settings=settings)

    with TestClient(app) as client:
        orig_bytes = _rich_image_bytes(size=(640, 512), seed=42)
        prot_bytes, _, _ = _protect_and_fetch(client, orig_bytes)

        with Image.open(BytesIO(prot_bytes)) as img:
            rgb = img.convert("RGB")
            w, h = rgb.size

            # Re-save at JPEG quality 90 (strips PNG manifest chunk)
            jpg90_buf = BytesIO()
            rgb.save(jpg90_buf, format="JPEG", quality=90)
            jpg90_bytes = jpg90_buf.getvalue()

            # Resize to 50% (strips PNG manifest chunk & scales down 50%)
            resized = rgb.resize((max(8, w // 2), max(8, h // 2)), Image.Resampling.LANCZOS)
            resize50_buf = BytesIO()
            resized.save(resize50_buf, format="PNG")
            resize50_bytes = resize50_buf.getvalue()

        det_jpg90 = client.post(
            "/api/editlab/detect",
            files={"image": ("prot_q90.jpg", jpg90_bytes, "image/jpeg")},
        )
        assert det_jpg90.status_code == 200
        assert det_jpg90.json()["status"] == "protected"

        det_r50 = client.post(
            "/api/editlab/detect",
            files={"image": ("prot_r50.png", resize50_bytes, "image/png")},
        )
        assert det_r50.status_code == 200
        assert det_r50.json()["status"] == "protected"


def test_phash_fallback_on_unprotected_original_and_toggle(
    tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(httpx, "post", lambda *a, **kw: (_ for _ in ()).throw(httpx.ConnectError("offline")))

    # Case A: SAFESNAP_FINGERPRINT_FALLBACK=true -> unprotected original version matches via pHash
    # with method="fingerprint" and lower confidence (< 0.90)
    settings_on = Settings(
        data_dir=tmp_path / "runtime_fp_on",
        use_mock_worker=True,
        upload_ttl_seconds=1.0,
        mock_delay_seconds=0.0,
        fingerprint_fallback=True,
    )
    app_on = create_app(settings=settings_on)
    orig_bytes = _rich_image_bytes(size=(512, 512), seed=77)
    with TestClient(app_on) as client:
        _protect_and_fetch(client, orig_bytes)
        det_orig_same_photo = client.post(
            "/api/editlab/detect",
            files={"image": ("unprotected_original.png", orig_bytes, "image/png")},
        )
        assert det_orig_same_photo.status_code == 200
        data_on = det_orig_same_photo.json()
        assert data_on["status"] == "protected"
        assert data_on["method"] == "fingerprint"
        assert 0.0 < data_on["confidence"] <= 0.85

    # Case B: SAFESNAP_FINGERPRINT_FALLBACK=false -> unprotected original returns status="original"
    settings_off = Settings(
        data_dir=tmp_path / "runtime_fp_off",
        use_mock_worker=True,
        upload_ttl_seconds=1.0,
        mock_delay_seconds=0.0,
        fingerprint_fallback=False,
    )
    app_off = create_app(settings=settings_off)
    with TestClient(app_off) as client:
        prot_bytes, _, _ = _protect_and_fetch(client, orig_bytes)
        det_orig_off = client.post(
            "/api/editlab/detect",
            files={"image": ("unprotected_original.png", orig_bytes, "image/png")},
        )
        assert det_orig_off.status_code == 200
        assert det_orig_off.json()["status"] == "original"
        assert det_orig_off.json()["method"] == "none"

        # Protected copy is still detected via watermark even when fingerprint fallback is off
        det_prot_off = client.post(
            "/api/editlab/detect",
            files={"image": ("protected.png", prot_bytes, "image/png")},
        )
        assert det_prot_off.status_code == 200
        assert det_prot_off.json()["status"] == "protected"
        assert det_prot_off.json()["method"] == "watermark"


def test_editlab_errors_corrupt_oversize_empty_prompt_and_editor_failure(
    tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(httpx, "post", lambda *a, **kw: (_ for _ in ()).throw(httpx.ConnectError("offline")))
    settings = Settings(
        data_dir=tmp_path / "runtime_errors",
        use_mock_worker=True,
        upload_ttl_seconds=1.0,
        mock_delay_seconds=0.0,
        max_upload_mb=1,
    )
    app = create_app(settings=settings)

    with TestClient(app) as client:
        valid_bytes = _rich_image_bytes(size=(512, 512), seed=55)

        # 1. Corrupt image -> 400 {error, message}
        corrupt = client.post(
            "/api/editlab/detect",
            files={"image": ("bad.png", b"not-a-valid-image-bytes", "image/png")},
        )
        assert corrupt.status_code == 400
        assert set(corrupt.json().keys()) == {"error", "message"}
        assert corrupt.json()["error"] == "invalid_image"

        # 2. Oversize file -> 413 {error, message}
        oversize = client.post(
            "/api/editlab/edit",
            files={"image": ("big.png", b"x" * (1024 * 1024 + 50), "image/png")},
            data={"prompt": "change background"},
        )
        assert oversize.status_code == 413
        assert set(oversize.json().keys()) == {"error", "message"}
        assert oversize.json()["error"] == "file_too_large"

        # 3. Empty / whitespace prompt -> 400 {error, message}
        empty_prompt = client.post(
            "/api/editlab/edit",
            files={"image": ("ok.png", valid_bytes, "image/png")},
            data={"prompt": "   "},
        )
        assert empty_prompt.status_code == 400
        assert set(empty_prompt.json().keys()) == {"error", "message"}
        assert empty_prompt.json()["error"] == "empty_prompt"

        # 4. Editor failure -> 502 {error, message}
        monkeypatch.setattr(
            app.state.container.worker_client,
            "edit_image",
            lambda *a, **kw: (_ for _ in ()).throw(RuntimeError("Simulated GPU worker crash")),
        )
        editor_fail = client.post(
            "/api/editlab/edit",
            files={"image": ("ok.png", valid_bytes, "image/png")},
            data={"prompt": "change the background to a beach"},
        )
        assert editor_fail.status_code == 502
        assert set(editor_fail.json().keys()) == {"error", "message"}
        assert editor_fail.json()["error"] == "editor_failed"
