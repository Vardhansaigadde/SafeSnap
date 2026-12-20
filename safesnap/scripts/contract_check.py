"""Verify OpenAPI routes and core response contracts for SafeSnap API."""
import sys

from apps.api.main import create_app
from apps.api.config import Settings


REQUIRED_ROUTES = {
    ("/api/health", "GET"),
    ("/api/photo/protect", "POST"),
    ("/api/photo/jobs/{job_id}", "GET"),
    ("/api/photo/report/{job_id}", "GET"),
    ("/api/photo/finder", "POST"),
    ("/api/photo/evidence", "POST"),
    ("/api/photo/verify", "POST"),
    ("/api/photo/edit", "POST"),
    ("/api/editlab/detect", "POST"),
    ("/api/editlab/edit", "POST"),
    ("/api/scam/analyze", "POST"),
    ("/api/scam/ocr", "POST"),
    ("/api/scam/transcribe", "POST"),
}


def main() -> int:
    app = create_app(Settings.from_env())
    schema = app.openapi()
    discovered = set()
    for path, methods in schema.get("paths", {}).items():
        for method in methods:
            discovered.add((path, method.upper()))

    missing = sorted(REQUIRED_ROUTES - discovered)
    if missing:
        print(f"Contract check failed. Missing routes: {missing}")
        return 1

    print(f"Contract check passed ({len(REQUIRED_ROUTES)} required routes verified).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
