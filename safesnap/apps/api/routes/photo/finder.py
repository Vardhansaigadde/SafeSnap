"""Stateless Source Finder route: POST /api/photo/finder (suspicious + original)."""
from pathlib import Path
import uuid

from fastapi import APIRouter, File, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import FinderResponse
from apps.api.routes.photo.protect import _validate_image_upload
from apps.api.services.scam.ocr_service import ApiServiceError

router = APIRouter()


@router.post("/finder", response_model=FinderResponse)
async def find_source(
    request: Request,
    suspicious: UploadFile = File(...),
    original: UploadFile = File(...),
) -> FinderResponse:
    """Statelessly compare suspicious + original images and highlight differences."""
    container: AppContainer = request.app.state.container

    susp_bytes = await suspicious.read()
    await suspicious.close()
    orig_bytes = await original.read()
    await original.close()

    susp_ext = _validate_image_upload(
        container, susp_bytes, suspicious.filename or "", suspicious.content_type or ""
    )
    orig_ext = _validate_image_upload(
        container, orig_bytes, original.filename or "", original.content_type or ""
    )

    query_id = uuid.uuid4().hex[:12]
    susp_path = container.uploads_dir / f"finder_susp_{query_id}{susp_ext}"
    orig_path = container.uploads_dir / f"finder_orig_{query_id}{orig_ext}"
    finder_dir = container.artifacts_dir / "finder"
    finder_dir.mkdir(parents=True, exist_ok=True)
    diff_filename = f"diff_{query_id}.png"
    diff_path = finder_dir / diff_filename

    try:
        susp_path.write_bytes(susp_bytes)
        orig_path.write_bytes(orig_bytes)
        with Image.open(susp_path) as p1, Image.open(orig_path) as p2:
            p1.verify()
            p2.verify()

        result = container.source_finder.compare_pair(
            suspicious=susp_path,
            original=orig_path,
            diff_output_path=diff_path,
        )
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    finally:
        # Stateless privacy guarantee: delete both uploaded images immediately after comparison.
        container.cleanup.schedule_delete([susp_path, orig_path], delay_seconds=0.0)
        if container.settings.upload_ttl_seconds > 0 and diff_path.is_file():
            container.cleanup.schedule_delete(
                diff_path, delay_seconds=container.settings.upload_ttl_seconds
            )

    diff_url = f"/api/photo/artifacts/finder/{diff_filename}" if diff_path.is_file() else None
    return FinderResponse(
        match=result.match,
        confidence=result.confidence,
        phash_distance=result.phash_distance,
        ssim=result.ssim,
        inliers=result.inliers,
        diff_map_url=diff_url,
    )
