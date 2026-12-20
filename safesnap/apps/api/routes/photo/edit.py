"""Compliant-editor gate & Edit Lab route: POST /api/photo/edit."""
import hashlib
import importlib
import importlib.util
from pathlib import Path
import uuid

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import JSONResponse
import numpy as np
from PIL import Image, ImageDraw, UnidentifiedImageError

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import EditGateResponse
from apps.api.routes.photo.protect import _validate_image_upload
from apps.api.services.scam.ocr_service import ApiServiceError
from packages.photo.provenance.verify import verify_image

router = APIRouter()


def _prompt_palette(prompt: str) -> tuple[tuple[int, int, int], tuple[int, int, int]]:
    """Choose deterministic background sky/ground tones from the edit prompt."""
    lower = (prompt or "").lower()
    if any(k in lower for k in ("beach", "ocean", "sea", "coast", "island")):
        return (56, 189, 248), (245, 208, 138)
    if any(k in lower for k in ("sunset", "warm", "golden", "evening")):
        return (249, 115, 22), (168, 85, 247)
    if any(k in lower for k in ("forest", "garden", "park", "green", "nature")):
        return (125, 211, 252), (34, 150, 83)
    if any(k in lower for k in ("night", "space", "galaxy", "dark", "neon")):
        return (15, 23, 42), (67, 56, 202)
    if any(k in lower for k in ("blue", "shirt", "studio")):
        return (59, 130, 246), (30, 58, 138)
    digest = hashlib.sha256(lower.encode("utf-8")).digest()
    return (80 + digest[0] % 150, 80 + digest[1] % 150, 80 + digest[2] % 150), (
        60 + digest[3] % 140,
        60 + digest[4] % 140,
        60 + digest[5] % 140,
    )


def _render_cpu_edit_preview(src_path: Path, prompt: str, out_path: Path) -> Path:
    """Create a prompt-driven background-edited preview when GPU SD-inpaint is unavailable."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src_path) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size
        src_arr = np.asarray(rgb, dtype=np.float32)

    top_col, bot_col = _prompt_palette(prompt)
    yy = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None]
    backdrop = (
        np.array(top_col, dtype=np.float32)[None, None, :] * (1.0 - yy)
        + np.array(bot_col, dtype=np.float32)[None, None, :] * yy
    )

    # Preserve an oval center subject region (soft feathered mask) and replace/blend background
    y_norm = (np.linspace(-1.0, 1.0, h, dtype=np.float32)[:, None]) ** 2 / (0.58**2)
    x_norm = (np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]) ** 2 / (0.52**2)
    dist = np.sqrt(x_norm + y_norm)
    subject_mask = np.clip((1.15 - dist) / 0.35, 0.0, 1.0)[:, :, None]

    bg_blend = 0.28 * src_arr + 0.72 * backdrop
    edited_arr = np.clip(subject_mask * src_arr + (1.0 - subject_mask) * bg_blend, 0, 255).astype(
        np.uint8
    )

    edited_img = Image.fromarray(edited_arr, mode="RGB")
    draw = ImageDraw.Draw(edited_img)
    banner_text = f"EDITED: {(prompt or 'background edit')[:42]}"
    draw.rectangle([10, 10, min(w - 10, 18 + len(banner_text) * 7), 34], fill=(15, 23, 42))
    draw.text((16, 16), banner_text, fill=(255, 255, 255))
    edited_img.save(out_path, format="PNG")
    return out_path


def _run_compliant_edit(
    container: AppContainer,
    src_path: Path,
    prompt: str,
    out_path: Path,
) -> str:
    """Run real SD-inpaint Edit Lab when enabled & torch available, else CPU edit preview."""
    if not container.settings.use_mock_worker:
        has_torch = importlib.util.find_spec("torch") is not None
        has_diffusers = importlib.util.find_spec("diffusers") is not None
        if has_torch and has_diffusers:
            try:
                mod = importlib.import_module("workers.gpu.edit_lab")
                edit_fn = getattr(mod, "edit", None)
                if callable(edit_fn):
                    edit_fn(
                        src_path,
                        prompt=prompt,
                        output_path=out_path,
                        registry=container.policy_registry,
                        public_keys=[container.policy_signer.public_key],
                    )
                    return "sd-inpaint"
            except Exception as exc:
                if getattr(exc, "error", "") == "EDIT_RESTRICTED":
                    raise
    _render_cpu_edit_preview(src_path, prompt, out_path)
    return "cpu-preview"


@router.post("/edit", response_model=EditGateResponse)
async def check_compliant_editor_gate(
    request: Request,
    file: UploadFile = File(...),
    prompt: str = Form("change the background to a beach"),
):
    """Enforce protection policy in SafeSnap's compliant editor; edit only if allowed."""
    container: AppContainer = request.app.state.container
    raw_bytes = await file.read()
    await file.close()

    suffix = _validate_image_upload(
        container=container,
        raw_bytes=raw_bytes,
        filename=file.filename or "",
        content_type=file.content_type or "",
    )

    edit_id = uuid.uuid4().hex[:12]
    temp_path = container.uploads_dir / f"editgate_{edit_id}{suffix}"
    edits_dir = container.artifacts_dir / "edits"
    edits_dir.mkdir(parents=True, exist_ok=True)
    edited_filename = f"edit_{edit_id}.png"
    edited_path = edits_dir / edited_filename

    try:
        temp_path.write_bytes(raw_bytes)
        with Image.open(temp_path) as probe:
            probe.verify()

        result = verify_image(
            temp_path,
            registry=container.policy_registry,
            public_keys=[container.policy_signer.public_key],
            max_phash_distance=container.settings.phash_threshold,
            enable_fingerprint_fallback=container.settings.fingerprint_fallback,
        )
        ai_editing = str(result.policy.get("policy", {}).get("ai_editing", ""))

        if result.status in ("valid", "recovered") and ai_editing == "notAllowed":
            return JSONResponse(
                status_code=403,
                content={
                    "error": "EDIT_RESTRICTED",
                    "message": (
                        f"Editing refused by SafeSnap compliant editor: image carries a {result.status} "
                        f"({result.method}) protection policy with ai_editing=notAllowed."
                    ),
                    "policy_id": result.policy_id,
                },
            )

        warning = None
        if result.status == "probable" and ai_editing == "notAllowed":
            warning = (
                f"Probable policy match (fingerprint confidence {result.confidence:.0%}) "
                f"for {result.policy_id}; review before editing."
            )

        clean_prompt = (prompt or "change the background to a beach").strip()
        edit_mode = _run_compliant_edit(container, temp_path, clean_prompt, edited_path)
        if container.settings.upload_ttl_seconds > 0 and edited_path.is_file():
            container.cleanup.schedule_delete(
                edited_path, delay_seconds=container.settings.upload_ttl_seconds
            )

        return EditGateResponse(
            allowed=True,
            status=result.status,  # type: ignore[arg-type]
            method=result.method,  # type: ignore[arg-type]
            policy_id=result.policy_id,
            warning=warning,
            notes=result.notes,
            prompt=clean_prompt,
            edit_mode=edit_mode,  # type: ignore[arg-type]
            edited_image_url=f"/api/photo/artifacts/edits/{edited_filename}",
        )
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ApiServiceError(400, "invalid_image", "Invalid or corrupted image file.") from exc
    finally:
        container.cleanup.schedule_delete(temp_path, delay_seconds=0.0)
