"""Background protection pipeline: protect -> watermark ID -> embed manifest -> hash -> timestamp."""
from pathlib import Path

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import (
    HashesSchema,
    ImagesSchema,
    InvisibilitySchema,
    ReportSchema,
    RobustnessRowSchema,
    TimestampSchema,
)
from apps.api.services.photo.hashing import sha256_file
from packages.photo.provenance.manifest_embed import embed_manifest
from packages.photo.provenance.policy import create_policy, derive_watermark_id
from packages.photo.provenance.watermark import (
    compute_invisibility_metrics,
    evaluate_watermark_robustness,
)
from packages.photo.provenance.watermark_id import embed_watermark_id
from packages.photo.sourcefinder.diff_map import compute_ssim_diff_map
from packages.photo.sourcefinder.phash import compute_phash_hex


def process_protection_job(
    container: AppContainer,
    job_id: str,
    original_path: Path,
    original_sha256: str,
) -> None:
    """Execute: 1) protect, 2) watermark ID, 3) manifest embed, 4) hash final PNG, 5) timestamp."""
    job_dir = container.artifacts_dir / job_id
    try:
        container.job_store.update_job(job_id, status="running")
        job_dir.mkdir(parents=True, exist_ok=True)

        raw_protected_path = job_dir / "protected_pre_wm.png"
        wm_protected_path = job_dir / "protected_pre_manifest.png"
        final_protected_path = job_dir / "protected.png"
        diff_map_path = job_dir / "diff_map.png"

        # Step 1: Protect (real Modal/local worker or mock fallback)
        worker_out = container.worker_client.protect_image(
            original_path=original_path,
            protected_path=raw_protected_path,
            job_id=job_id,
        )

        # Step 2: Derive policy_id & 32-bit watermark ID, then embed invisible DCT watermark
        policy_id = f"pol_{job_id}"
        watermark_id = derive_watermark_id(policy_id)
        embed_watermark_id(
            worker_out.protected_path,
            watermark_id=watermark_id,
            output_path=wm_protected_path,
        )
        raw_protected_path.unlink(missing_ok=True)

        # Step 3: Compute pHash fingerprint, sign canonical policy with Ed25519, register, & embed manifest
        fingerprint = compute_phash_hex(wm_protected_path)
        policy_obj = create_policy(
            fingerprint=fingerprint,
            key_id=container.policy_signer.key_id,
            policy_id=policy_id,
            ai_editing="notAllowed",
            ai_training="notAllowed",
            ttl_days=container.settings.policy_ttl_days,
        )
        signed_bundle = container.policy_signer.sign(policy_obj.to_dict())
        container.policy_registry.register(
            policy_dict=signed_bundle.payload,
            signature=signed_bundle.signature,
            watermark_id=watermark_id,
            public_key_pem=container.policy_signer.public_key_pem,
        )
        embed_manifest(
            wm_protected_path,
            manifest=signed_bundle.to_dict(),
            output_path=final_protected_path,
        )
        wm_protected_path.unlink(missing_ok=True)

        # Step 4: Hash the FINAL watermarked + manifest-embedded PNG
        protected_sha256 = sha256_file(final_protected_path)

        # Step 5: Timestamp final PNG hash via RFC 3161 first, else labelled server fallback
        signed_ts = container.signer.sign_hash(protected_sha256)

        psnr, ssim = compute_invisibility_metrics(original_path, final_protected_path)
        compute_ssim_diff_map(original_path, final_protected_path, output_path=diff_map_path)

        wm_entries = evaluate_watermark_robustness(final_protected_path, watermark_id)
        robustness_rows = [
            RobustnessRowSchema(
                condition=entry.condition,
                recovered=entry.recovered,
                method="watermark" if entry.recovered else "fingerprint",
                decode_rate=round(float(entry.bit_accuracy), 4),
                status="pass" if entry.recovered else ("partial" if entry.bit_accuracy >= 0.75 else "fail"),
            )
            for entry in wm_entries
        ]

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
            policy_id=policy_id,
            policy=signed_bundle.payload,
            robustness=robustness_rows,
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
