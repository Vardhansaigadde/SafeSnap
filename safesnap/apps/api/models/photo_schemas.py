"""Pydantic schemas for /api/photo/* endpoints."""
from typing import Literal, Optional
from pydantic import BaseModel, Field

JobStatus = Literal["queued", "running", "done", "failed"]
TestResultLabel = Literal["pass", "partial", "fail"]
GradeLabel = Literal["Strong", "Partial", "Weak"]


class ProtectResponse(BaseModel):
    """Response returned by POST /api/photo/protect."""

    job_id: str
    status: JobStatus


class HashesSchema(BaseModel):
    """SHA-256 digests of the normalized original and final protected PNG."""

    original_sha256: str
    protected_sha256: str


class TimestampSchema(BaseModel):
    """RFC 3161 timestamp or labelled Ed25519 server fallback."""

    time: str
    signature: str
    label: str = "server timestamp (weak evidence)"
    authority: str = "local-ed25519"
    is_rfc3161: bool = False


class InvisibilitySchema(BaseModel):
    """Visual similarity metrics between normalized original and protected images."""

    psnr: float
    ssim: float


class TestResultSchema(BaseModel):
    """Single adversarial robustness evaluation record."""

    condition: str
    model: str
    prompt: str
    edit_diff_ssim: float
    clip_score: float
    result: TestResultLabel


class ImagesSchema(BaseModel):
    """URLs for viewing original, protected, and difference-map images."""

    original_url: str
    protected_url: str
    diff_map_url: str


class ReportSchema(BaseModel):
    """Protection and provenance report."""

    job_id: str
    hashes: HashesSchema
    timestamp: TimestampSchema
    invisibility: InvisibilitySchema
    tests: list[TestResultSchema] = Field(default_factory=list)
    grade: GradeLabel
    images: ImagesSchema
    worker_mode: Literal["modal", "local", "mock", "mock-fallback"] = "mock"


class JobStatusResponse(BaseModel):
    """Response returned by GET /api/photo/jobs/{job_id}."""

    job_id: str
    status: JobStatus
    report: Optional[ReportSchema] = None
    error: Optional[str] = None


class FinderResponse(BaseModel):
    """Response returned by stateless POST /api/photo/finder."""

    match: bool
    confidence: float
    phash_distance: int
    ssim: float
    inliers: int
    diff_map_url: Optional[str] = None


class EvidenceRequest(BaseModel):
    """Request body for POST /api/photo/evidence."""

    job_id: str
