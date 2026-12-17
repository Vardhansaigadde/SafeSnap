"""Scam Shield router package."""
from fastapi import APIRouter

from apps.api.routes.scam.analyze import router as analyze_router
from apps.api.routes.scam.ocr import router as ocr_router
from apps.api.routes.scam.transcribe import router as transcribe_router

router = APIRouter(prefix="/api/scam", tags=["scam"])
router.include_router(analyze_router)
router.include_router(ocr_router)
router.include_router(transcribe_router)
