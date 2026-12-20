"""Edit Lab routes: POST /api/editlab/detect and POST /api/editlab/edit."""
from pathlib import Path
from typing import Optional
import uuid

from fastapi import APIRouter, File, Form, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from apps.api.config import AppContainer
from apps.api.models.editlab_schemas import (
    DetectMethod,
    DetectStatus,
    EditLabDetectResponse,
    EditLabEditResponse,
)
from apps.api.routes.photo.protect import _validate_image_upload
from apps.api.services.scam.ocr_service import ApiServiceError
from packages.photo.provenance.verify import VerifyResult, verify_image

router = APIRouter(prefix="/api/editlab", tags=["editlab"])

PROTECTED_REFUSAL_MESSAGE = "Editing restricted. This photo is protected by its owner."


async def _read_upload_image(
    container: AppContainer,
    image: Optional[UploadFile],
    file: Optional[UploadFile],
) -> tuple[bytes, str]:
    upload = image or file
    if upload is None:
        raise ApiServiceError(422, "validation_error", "An image upload ('image' or 'file') is required.")
    raw_bytes = await upload.read()
    await upload.close()
    suffix = _validate_image_upload(
        container=container,
        raw_bytes=raw_bytes,
        filename=upload.filename or "",
        content_type=upload.content_type or "",
    )
    return raw_bytes, suffix


def _map_verify_to_detect(res: VerifyResult) -> tuple[DetectStatus, DetectMethod, float]:
    """Map 3-layer verification output to Edit Lab detect contract."""
    ai_editing = str(res.policy.get("policy", {}).get("ai_editing", "notAllowed"))

    if res.status in ("valid", "recovered") and ai_editing == "notAllowed":
        # Manifest-verified files also carry the embedded watermark; report under spec methods.
        return "protected", "watermark", round(float(res.confidence), 4)

    if res.status == "probable" and ai_editing == "notAllowed":
        return "protected", "fingerprint", round(float(res.confidence), 4)

    return "original", "none", 0.0


@router.post("/detect", response_model=EditLabDetectResponse)
async def detect_image_protection(
    request: Request,
    image: Optional[UploadFile] = File(None),
    file: Optional[UploadFile] = File(None),
) -> EditLabDetectResponse:
    """Detect whether an uploaded photo is Protected or Original."""
    container: AppContainer = request.app.state.container
    raw_bytes, suffix = await _read_upload_image(container, image=image, file=file)

    temp_path = container.uploads_dir / f"detect_{uuid.uuid4().hex[:12]}{suffix}"
    try:
        temp_path.write_bytes(raw_bytes)
        with Image.open(temp_path) as probe:
            probe.verify()

        res = verify_image(
            temp_path,
            registry=container.policy_registry,
            public_keys=[container.policy_signer.public_key],
            max_phash_distance=container.settings.phash_threshold,
            enable_fingerprint_fallback=container.settings.fingerprint_fallback,
        )
        status, method, confidence = _map_verify_to_detect(res)
        return EditLabDetectResponse(
            status=status,
            method=method,
            confidence=confidence,
            policy_id=res.policy_id if status == "protected" else "",
            notes=res.notes,
        )
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    finally:
        container.cleanup.schedule_delete(temp_path, delay_seconds=0.0)


@router.post("/edit", response_model=EditLabEditResponse)
async def edit_image_with_gate(
    request: Request,
    image: Optional[UploadFile] = File(None),
    file: Optional[UploadFile] = File(None),
    prompt: str = Form(""),
) -> EditLabEditResponse:
    """Detect protection first; refuse protected photos or edit original photos."""
    container: AppContainer = request.app.state.container
    raw_bytes, suffix = await _read_upload_image(container, image=image, file=file)

    clean_prompt = (prompt or "").strip()
    if not clean_prompt:
        raise ApiServiceError(400, "empty_prompt", "Edit prompt must not be empty.")

    edit_id = uuid.uuid4().hex[:12]
    temp_path = container.uploads_dir / f"editlab_{edit_id}{suffix}"
    edits_dir = container.artifacts_dir / "edits"
    edits_dir.mkdir(parents=True, exist_ok=True)
    edited_filename = f"editlab_{edit_id}.png"
    edited_path = edits_dir / edited_filename

    try:
        temp_path.write_bytes(raw_bytes)
        with Image.open(temp_path) as probe:
            probe.verify()

        res = verify_image(
            temp_path,
            registry=container.policy_registry,
            public_keys=[container.policy_signer.public_key],
            max_phash_distance=container.settings.phash_threshold,
            enable_fingerprint_fallback=container.settings.fingerprint_fallback,
        )
        detect_status, method, confidence = _map_verify_to_detect(res)

        if detect_status == "protected":
            # Protected: do NOT call the editor.
            return EditLabEditResponse(
                status="protected",
                message=PROTECTED_REFUSAL_MESSAGE,
                method=method,
                confidence=confidence,
                policy_id=res.policy_id,
                prompt=clean_prompt,
            )

        try:
            worker_out = container.worker_client.edit_image(
                image_path=temp_path,
                prompt=clean_prompt,
                output_path=edited_path,
            )
        except Exception as exc:
            raise ApiServiceError(
                502,
                "editor_failed",
                f"Image editor failed while processing prompt: {exc}",
            ) from exc

        if container.settings.upload_ttl_seconds > 0 and edited_path.is_file():
            container.cleanup.schedule_delete(
                edited_path, delay_seconds=container.settings.upload_ttl_seconds
            )

        return EditLabEditResponse(
            status="edited",
            message="Original image edited with prompt.",
            image=f"/api/photo/artifacts/edits/{edited_filename}",
            method="none",
            confidence=0.0,
            prompt=clean_prompt,
            edit_mode=worker_out.worker_mode,
            is_mock=worker_out.is_mock,
            label="Demo result" if worker_out.is_mock else None,
        )
    except ApiServiceError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    finally:
        container.cleanup.schedule_delete(temp_path, delay_seconds=0.0)
