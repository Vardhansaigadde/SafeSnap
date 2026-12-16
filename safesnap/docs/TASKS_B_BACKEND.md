# Member B - Backend lead
**Owns:** `apps/api/`, `packages/provenance/`, `packages/sourcefinder/`.

## Day 1
- [ ] FastAPI skeleton in `apps/api/main.py`: `POST /api/protect` and `GET /api/jobs/{id}` returning MOCK data that follows docs/API_CONTRACT.md.
- [ ] Pydantic schemas in `apps/api/models/schemas.py` matching the contract.
- [ ] `services/exif_strip.py`: re-save image without metadata. Test: GPS tags are gone.
- [ ] `services/resize.py`: resize to 512-768 px keeping aspect ratio.

## Day 2
- [ ] SHA-256 hash of original and protected files.
- [ ] Simple job queue (in-memory or SQLite) with statuses queued/running/done/failed.
- [ ] Mock GPU worker: returns a pre-made protected image after 3 seconds so C is never blocked.
- [ ] `services/cleanup.py`: timed deletion of uploads after processing.

## Phase 2
- [ ] `packages/provenance/`: invisible watermark (e.g. `invisible-watermark`), signed timestamp (RFC 3161 if possible, else Ed25519 server signature). Test how watermark survives JPEG/resize and report honestly.
- [ ] Connect the real GPU worker from A (replace the mock).

## Phase 3
- [ ] `packages/sourcefinder/`: pHash shortlist, ORB/SIFT matching, homography alignment, SSIM difference map, confidence score. `POST /api/finder`.

## Done means
All endpoints in the contract work, run with `uvicorn apps.api.main:app`, uploads are deleted, and every function has a test.
