"""SafeSnap API entrypoint (Member B): mounts health, photo, and scam routers."""
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from apps.api.config import AppContainer, Settings
from apps.api.models.common import ErrorResponse
from apps.api.routes.editlab import router as editlab_router
from apps.api.routes.health import router as health_router
from apps.api.routes.photo import router as photo_router
from apps.api.routes.scam import router as scam_router
from apps.api.services.scam.ocr_service import ApiServiceError


def _error_response(status_code: int, error: str, message: str) -> JSONResponse:
    payload = ErrorResponse(error=error, message=message).model_dump()
    return JSONResponse(status_code=status_code, content=payload)


def create_app(settings: Optional[Settings] = None) -> FastAPI:
    """Application factory for SafeSnap FastAPI server."""
    cfg = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        container = AppContainer(cfg)
        application.state.container = container
        try:
            yield
        finally:
            container.close()

    application = FastAPI(title="SafeSnap API", version="0.1.0", lifespan=lifespan)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(ApiServiceError)
    async def handle_api_service_error(_: Request, exc: ApiServiceError) -> JSONResponse:
        return _error_response(exc.status_code, exc.error, exc.message)

    @application.exception_handler(HTTPException)
    async def handle_http_exception(_: Request, exc: HTTPException) -> JSONResponse:
        return _error_response(exc.status_code, f"http_{exc.status_code}", str(exc.detail))

    @application.exception_handler(RequestValidationError)
    async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        first = exc.errors()[0] if exc.errors() else {}
        loc = ".".join(str(part) for part in first.get("loc", []))
        msg = first.get("msg", "Invalid request parameters.")
        return _error_response(422, "validation_error", f"{loc}: {msg}" if loc else msg)

    @application.exception_handler(Exception)
    async def handle_unexpected_error(_: Request, __: Exception) -> JSONResponse:
        return _error_response(500, "internal_error", "An unexpected internal error occurred.")

    @application.get("/")
    def root() -> dict:
        return {
            "service": "SafeSnap API",
            "ok": True,
            "docs": "/docs",
            "health": "/api/health",
        }

    @application.get("/favicon.ico", include_in_schema=False)
    def favicon() -> Response:
        return Response(status_code=204)

    application.include_router(health_router)
    application.include_router(photo_router)
    application.include_router(editlab_router)
    application.include_router(scam_router)
    return application


app = create_app()
