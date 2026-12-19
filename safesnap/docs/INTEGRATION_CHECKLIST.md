# SafeSnap v0.1-demo Integration Checklist

- [x] **Port & Proxy**: FastAPI runs on `http://127.0.0.1:8765`; Vite proxies `/api` to `http://127.0.0.1:8765`.
- [x] **Photo Protect Pipeline**: `POST /api/photo/protect` -> EXIF strip -> 512–768 px resize -> worker (`modal` / `local` / `mock`) -> DCT watermark -> SHA-256 -> RFC 3161 / labelled `local-ed25519` fallback -> SSIM diff map -> `GET /api/photo/jobs/{job_id}` & `/api/photo/report/{job_id}`.
- [x] **Evidence Pack PDF**: `POST /api/photo/evidence` delegates to `packages/photo/evidence` (ReportLab) and downloads a valid PDF with `1930` / `cybercrime.gov.in` guidance and honest limits.
- [x] **Stateless Source Finder**: Frontend `SourceFinderPage` uploads both `suspicious` and `original` to `POST /api/photo/finder`, receives `match`, `confidence`, `phash_distance`, `ssim`, `inliers`, and `diff_map_url`, and deletes both uploads immediately.
- [x] **Scam Shield Pipeline**: `POST /api/scam/analyze` runs `packages/scam/engine` (`analyze_scam`) + `packages/scam/playbooks/*.yaml` (`digital_arrest`, `job`, `blackmail`, `kyc`, `upi_qr`), supports `already_paid` urgent `1930` prioritization, and connects `/api/scam/ocr` + `/api/scam/transcribe`.
- [x] **Honest Claims & Privacy**: No "prevents deepfakes" or "blocks ChatGPT" claims; weak fallback timestamps clearly labelled; uploads deleted on schedule; no secrets tracked.
- [x] **Automated Checks**: `pytest`, `scripts/contract_check.py`, `scripts/check_secrets.sh`, `apps/web` `npm test`, and `npm run build` all pass.
