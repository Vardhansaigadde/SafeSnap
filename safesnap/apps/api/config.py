"""Application configuration, upload limits, and dependency container."""
from dataclasses import dataclass
import os
from pathlib import Path
import tempfile
from typing import Tuple

from apps.api.services.photo.cleanup import CleanupScheduler
from apps.api.services.photo.job_store import JobStore
from apps.api.services.photo.worker_client import WorkerClient
from packages.photo.provenance.policy import DEFAULT_POLICY_TTL_DAYS
from packages.photo.provenance.registry import PolicyRegistry
from packages.photo.provenance.signing import PolicySigner
from packages.photo.provenance.timestamp import DEFAULT_PUBLIC_TSA_URL, TimestampSigner
from packages.photo.sourcefinder.finder import SourceFinder


def _parse_bool(value: str, default: bool = True) -> bool:
    cleaned = value.strip().lower()
    if not cleaned:
        return default
    if cleaned in {"1", "true", "yes", "on"}:
        return True
    if cleaned in {"0", "false", "no", "off"}:
        return False
    return default


def _parse_csv(value: str, default: Tuple[str, ...]) -> Tuple[str, ...]:
    items = tuple(part.strip().lower() for part in value.split(",") if part.strip())
    return items or default


@dataclass
class Settings:
    """Runtime settings for SafeSnap API."""

    data_dir: Path
    use_mock_worker: bool = True
    modal_worker_url: str = ""
    modal_token_id: str = ""
    modal_token_secret: str = ""
    rfc3161_tsa_url: str = DEFAULT_PUBLIC_TSA_URL
    max_upload_mb: int = 10
    allowed_image_types: Tuple[str, ...] = ("image/jpeg", "image/png")
    allowed_audio_types: Tuple[str, ...] = (
        "audio/wav",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp4",
        "audio/ogg",
        "audio/webm",
    )
    upload_ttl_seconds: float = 60.0
    mock_delay_seconds: float = 0.5
    policy_ttl_days: int = DEFAULT_POLICY_TTL_DAYS
    policy_registry_path: str = ""
    phash_threshold: int = 10
    fingerprint_fallback: bool = True

    @property
    def max_upload_bytes(self) -> int:
        return max(1, self.max_upload_mb) * 1024 * 1024

    @classmethod
    def from_env(cls) -> "Settings":
        default_dir = Path(tempfile.gettempdir()) / "safesnap_runtime"
        data_dir = Path(os.environ.get("SAFESNAP_DATA_DIR") or str(default_dir))
        use_mock = _parse_bool(os.environ.get("USE_MOCK_WORKER", "true"), default=True)
        modal_url = (
            os.environ.get("MODAL_WORKER_URL")
            or os.environ.get("SAFESNAP_GPU_WORKER_URL")
            or ""
        ).strip()
        return cls(
            data_dir=data_dir,
            use_mock_worker=use_mock,
            modal_worker_url=modal_url,
            modal_token_id=os.environ.get("MODAL_TOKEN_ID", "").strip(),
            modal_token_secret=os.environ.get("MODAL_TOKEN_SECRET", "").strip(),
            rfc3161_tsa_url=os.environ.get("RFC3161_TSA_URL", DEFAULT_PUBLIC_TSA_URL).strip(),
            max_upload_mb=int(os.environ.get("MAX_UPLOAD_MB", "10")),
            allowed_image_types=_parse_csv(
                os.environ.get("ALLOWED_IMAGE_TYPES", ""),
                ("image/jpeg", "image/png"),
            ),
            allowed_audio_types=_parse_csv(
                os.environ.get("ALLOWED_AUDIO_TYPES", ""),
                ("audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4", "audio/ogg", "audio/webm"),
            ),
            upload_ttl_seconds=float(os.environ.get("UPLOAD_TTL_SECONDS", "60")),
            mock_delay_seconds=float(os.environ.get("SAFESNAP_MOCK_DELAY_SECONDS", "0.5")),
            policy_ttl_days=int(os.environ.get("SAFESNAP_POLICY_TTL_DAYS", str(DEFAULT_POLICY_TTL_DAYS))),
            policy_registry_path=os.environ.get("SAFESNAP_POLICY_REGISTRY_PATH", "").strip(),
            phash_threshold=int(os.environ.get("SAFESNAP_PHASH_THRESHOLD", "10")),
            fingerprint_fallback=_parse_bool(
                os.environ.get("SAFESNAP_FINGERPRINT_FALLBACK", "true"), default=True
            ),
        )


class AppContainer:
    """Holds initialized services attached to ``app.state.container``."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.uploads_dir = settings.data_dir / "uploads"
        self.artifacts_dir = settings.data_dir / "artifacts"
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        self.artifacts_dir.mkdir(parents=True, exist_ok=True)

        self.job_store = JobStore(settings.data_dir / "safesnap.db")
        registry_db = (
            Path(settings.policy_registry_path)
            if settings.policy_registry_path
            else settings.data_dir / "policy_registry.db"
        )
        self.policy_registry = PolicyRegistry(registry_db)
        self.policy_signer = PolicySigner.from_env_or_ephemeral()
        self.cleanup = CleanupScheduler(default_delay_seconds=settings.upload_ttl_seconds)
        self.signer = TimestampSigner.from_env_or_ephemeral(tsa_url=settings.rfc3161_tsa_url)
        self.worker_client = WorkerClient(
            use_mock_worker=settings.use_mock_worker,
            modal_worker_url=settings.modal_worker_url,
            modal_token_id=settings.modal_token_id,
            modal_token_secret=settings.modal_token_secret,
            mock_delay_seconds=settings.mock_delay_seconds,
        )
        self.source_finder = SourceFinder()

    def close(self) -> None:
        self.cleanup.cancel_all()
        self.policy_registry.close()
        self.job_store.close()
