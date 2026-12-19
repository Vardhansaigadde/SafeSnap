"""Pydantic schemas for /api/scam/* endpoints."""
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

RiskLevel = Literal["low", "medium", "high"]


class ScamAnalyzeRequest(BaseModel):
    """Request body for POST /api/scam/analyze."""

    text: str = Field(..., min_length=1, max_length=20000)
    language: str = "auto"
    source: Literal["text", "ocr", "stt"] = "text"
    already_paid: bool = False


class ScamTacticHighlightSchema(BaseModel):
    """Highlighted manipulation phrase and plain-language explanation."""

    phrase: str
    tactic: str
    tacticLabel: str
    explanation: str


class ScamMatchedSignalSchema(BaseModel):
    """Matched signal group inside a scam playbook."""

    id: str
    tactic: Optional[str] = None
    label: str
    matched_terms: List[str] = Field(default_factory=list)


class ScamMatchedPlaybookSchema(BaseModel):
    """Matched scam playbook card returned to the UI."""

    id: str
    title: str
    severity: str
    summary: str
    score: int = 0
    matched_signals: List[ScamMatchedSignalSchema] = Field(default_factory=list)
    actions: List[str] = Field(default_factory=list)
    dont_do: List[str] = Field(default_factory=list)


class ScamReportRouteSchema(BaseModel):
    """Official reporting channel link/action."""

    id: str
    label: str
    sublabel: str
    href: str
    external: bool = True
    urgentWhenPaid: bool = False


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
    flagged: bool = False
    already_paid: bool = False
    input_text: str = ""
    explanation: str = ""
    tactics: List[ScamTacticHighlightSchema] = Field(default_factory=list)
    matched_playbooks: List[ScamMatchedPlaybookSchema] = Field(default_factory=list)
    actions: List[str] = Field(default_factory=list)
    report_routes: List[ScamReportRouteSchema] = Field(default_factory=list)
    no_red_flags_note: str = (
        "No known red flags were detected in this text. This does NOT prove the message is safe—"
        "scammers change wording often, so always verify independently."
    )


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
