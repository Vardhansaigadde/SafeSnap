"""Pydantic schemas for /api/scam/* endpoints."""
from typing import List, Literal
from pydantic import BaseModel, Field

RiskLevel = Literal["low", "medium", "high"]


class ScamAnalyzeRequest(BaseModel):
    """Request body for POST /api/scam/analyze."""

    text: str = Field(..., min_length=1, max_length=20000)
    language: str = "auto"
    source: Literal["text", "ocr", "stt"] = "text"


class ScamAnalyzeResponse(BaseModel):
    """Response returned by POST /api/scam/analyze."""

    category: str
    pressure_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    signals: List[str] = Field(default_factory=list)
    do_this_now: List[str] = Field(default_factory=list)
    helpline: str = "Call 1930 or report at https://cybercrime.gov.in"
    engine: str = "rules-fallback"
    is_mock: bool = False


class OcrResponse(BaseModel):
    """Response returned by POST /api/scam/ocr."""

    text: str
    language: str
    engine: str
    is_mock: bool = False


class TranscribeResponse(BaseModel):
    """Response returned by POST /api/scam/transcribe."""

    text: str
    language: str
    engine: str
    is_mock: bool = False
