"""Photo router package."""
from fastapi import APIRouter

from apps.api.routes.photo.edit import router as edit_router
from apps.api.routes.photo.evidence import router as evidence_router
from apps.api.routes.photo.finder import router as finder_router
from apps.api.routes.photo.jobs import router as jobs_router
from apps.api.routes.photo.protect import router as protect_router
from apps.api.routes.photo.report import router as report_router
from apps.api.routes.photo.verify import router as verify_router

router = APIRouter(prefix="/api/photo", tags=["photo"])
router.include_router(protect_router)
router.include_router(jobs_router)
router.include_router(report_router)
router.include_router(finder_router)
router.include_router(evidence_router)
router.include_router(verify_router)
router.include_router(edit_router)
