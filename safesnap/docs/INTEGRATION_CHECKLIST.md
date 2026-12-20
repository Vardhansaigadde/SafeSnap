# SafeSnap Integration & Submission Checklist

- [x] **Port & Proxy**: FastAPI runs on `http://127.0.0.1:8765`; Vite proxies `/api` to `http://127.0.0.1:8765`.
- [x] **Photo Protect & Policy Pipeline (`v0.2`)**: `POST /api/photo/protect` -> EXIF strip -> 512–768 px normalize -> worker (`modal` / `local` / `mock`) -> 32-bit DCT watermark (`CRC-8`) -> Ed25519 signed policy + SQLite registry + PNG `SafeSnap-Policy` chunk -> SHA-256 -> RFC 3161 / labelled `local-ed25519` fallback -> `GET /api/photo/jobs/{job_id}` & `/api/photo/report/{job_id}`.
- [x] **Policy Verify & Compliant Edit Lab**: `POST /api/photo/verify`, `POST /api/photo/edit`, `POST /api/editlab/detect`, and `POST /api/editlab/edit` enforce `manifest` -> `watermark` -> `fingerprint` lookup (configurable `SAFESNAP_FINGERPRINT_FALLBACK`), refusing protected edits (`EDIT_RESTRICTED`) while editing unprotected originals.
- [x] **Evidence Pack & Stateless Finder Endpoints**: `POST /api/photo/evidence` generates a ReportLab PDF; `POST /api/photo/finder` compares suspicious + original pairs statelessly and deletes uploads immediately.
- [x] **Streamlined Web UI (`apps/web`)**: `Home`, `Photo Protection` (`Upload`, `Camera`, `Verify`, `Edit Lab`), and `Scam Check` (`Check`, `Result`, `Family Card`) in `EN / TE / HI`.
- [x] **Scam Shield Pipeline**: `POST /api/scam/analyze` runs `packages/scam/engine` (`analyze_scam`) + `packages/scam/playbooks/*.yaml` (`digital_arrest`, `job`, `blackmail`, `kyc`, `upi_qr`), supports `already_paid` urgent `1930` prioritization, and connects `/api/scam/ocr` + `/api/scam/transcribe`.
- [x] **Honest Claims & Privacy**: No "prevents deepfakes" or "blocks ChatGPT" claims; weak fallback timestamps clearly labelled; uploads deleted on schedule; no secrets, keys, `.env`, or DB files tracked.
- [x] **Automated Checks**: `pytest` (32 passed), `scripts/contract_check.py` (13 routes verified), secret scan, `apps/web` `npm test` (17 files, 60 passed), and `npm run build` all pass.
