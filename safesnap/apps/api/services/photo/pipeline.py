"""Background protection pipeline enforcing: protect -> watermark -> hash -> timestamp."""
from pathlib import Path

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import (
    HashesSchema,
    ImagesSchema,
    InvisibilitySchema,
    ReportSchema,
    TimestampSchema,
)
from apps.api.services.photo.hashing import sha256_file
from packages.photo.provenance.watermark import compute_invisibility_metrics, embed_watermark
from packages.photo.sourcefinder.diff_map import compute_ssim_diff_map


def process_protection_job(
    container: AppContainer,
    job_id: str,
    original_path: Path,
    original_sha256: str,
) -> None:
    """Execute: 1) protect, 2) watermark, 3) hash final PNG, 4) RFC 3161/fallback timestamp."""
    job_dir = container.artifacts_dir / job_id
    try:
        container.job_store.update_job(job_id, status="running")
        job_dir.mkdir(parents=True, exist_ok=True)

        raw_protected_path = job_dir / "protected_pre_wm.png"
        final_protected_path = job_dir / "protected.png"
        diff_map_path = job_dir / "diff_map.png"

        # Step 1: Protect (real Modal/local worker or mock fallback)
        worker_out = container.worker_client.protect_image(
            original_path=original_path,
            protected_path=raw_protected_path,
            job_id=job_id,
        )

        # Step 2: Embed invisible DCT watermark onto the protected PNG
        embed_watermark(worker_out.protected_path, job_id, output_path=final_protected_path)
        raw_protected_path.unlink(missing_ok=True)

        # Step 3: Hash the FINAL watermarked PNG
        protected_sha256 = sha256_file(final_protected_path)

        # Step 4: Timestamp final PNG hash via RFC 3161 first, else labelled server fallback
        signed_ts = container.signer.sign_hash(protected_sha256)

        psnr, ssim = compute_invisibility_metrics(original_path, final_protected_path)
        compute_ssim_diff_map(original_path, final_protected_path, output_path=diff_map_path)

        report = ReportSchema(
            job_id=job_id,
            hashes=HashesSchema(
                original_sha256=original_sha256,
                protected_sha256=protected_sha256,
            ),
            timestamp=TimestampSchema(
                time=signed_ts.time,
                signature=signed_ts.signature,
                label=signed_ts.label,
                authority=signed_ts.authority,
                is_rfc3161=signed_ts.is_rfc3161,
            ),
            invisibility=InvisibilitySchema(psnr=psnr, ssim=ssim),
            tests=worker_out.tests,
            grade=worker_out.grade,
            images=ImagesSchema(
                original_url=f"/api/photo/artifacts/{job_id}/original.png",
                protected_url=f"/api/photo/artifacts/{job_id}/protected.png",
                diff_map_url=f"/api/photo/artifacts/{job_id}/diff_map.png",
            ),
            worker_mode=worker_out.worker_mode,
        )
        container.job_store.update_job(job_id, status="done", report=report)
    except Exception as exc:
        container.job_store.update_job(job_id, status="failed", error=str(exc))
    finally:
        # Timed deletion of temporary job artifacts after UPLOAD_TTL_SECONDS.
        if container.settings.upload_ttl_seconds > 0:
            container.cleanup.schedule_delete(
                job_dir, delay_seconds=container.settings.upload_ttl_seconds
            )
