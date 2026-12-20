"""Pydantic schemas for /api/editlab/* endpoints."""
from typing import Literal, Optional
from pydantic import BaseModel, Field

DetectStatus = Literal["protected", "original"]
DetectMethod = Literal["watermark", "fingerprint", "none"]
EditLabStatus = Literal["protected", "edited"]


class EditLabDetectResponse(BaseModel):
    """Response returned by POST /api/editlab/detect."""

    status: DetectStatus
    method: DetectMethod
    confidence: float = Field(0.0, ge=0.0, le=1.0)
    policy_id: str = ""
    notes: str = ""


class EditLabEditResponse(BaseModel):
    """Response returned by POST /api/editlab/edit."""

    status: EditLabStatus
    message: str = ""
    image: Optional[str] = None
    method: Optional[DetectMethod] = None
    confidence: Optional[float] = None
    policy_id: str = ""
    prompt: str = ""
    edit_mode: Optional[str] = None
    is_mock: bool = False
    label: Optional[str] = None
