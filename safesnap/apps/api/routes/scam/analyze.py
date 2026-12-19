"""Route for POST /api/scam/analyze."""
from fastapi import APIRouter

from apps.api.models.scam_schemas import ScamAnalyzeRequest, ScamAnalyzeResponse
from apps.api.services.scam.analyzer_service import analyze_scam_text

router = APIRouter()


@router.post("/analyze", response_model=ScamAnalyzeResponse)
def analyze_scam(payload: ScamAnalyzeRequest) -> ScamAnalyzeResponse:
    """Analyze pasted, OCR-extracted, or transcribed text for scam patterns."""
    return analyze_scam_text(
        text=payload.text,
        language=payload.language,
        already_paid=payload.already_paid,
    )
