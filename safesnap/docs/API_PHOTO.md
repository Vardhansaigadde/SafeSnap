# SafeSnap Photo API Contract (`/api/photo/*`)

Authoritative schemas live in `apps/api/models/photo_schemas.py`.

## `POST /api/photo/protect`
- Multipart form-data: `file` (`.jpg`, `.jpeg`, `.png`, max `MAX_UPLOAD_MB` = 10 MB).
- Strips EXIF/GPS, normalizes to PNG (512–768 px), computes `original_sha256`, deletes raw upload immediately, and queues background protection job.
- Response: `{"job_id": "<id>", "status": "queued"}`

## `GET /api/photo/jobs/{job_id}`
- Response: `{"job_id": "...", "status": "queued|running|done|failed", "report": <ReportSchema|null>, "error": <string|null>}`

## `GET /api/photo/report/{job_id}`
- Returns `ReportSchema` directly when `status == "done"`:
  - `hashes`: `{original_sha256, protected_sha256}` (hash of final watermarked PNG)
  - `timestamp`: `{time, signature, label, authority, is_rfc3161}`
  - `invisibility`: `{psnr, ssim}`
  - `tests`: list of `{condition, model, prompt, edit_diff_ssim, clip_score, result}`
  - `grade`: `"Strong" | "Partial" | "Weak"`
  - `images`: `{original_url, protected_url, diff_map_url}`
  - `worker_mode`: `"modal" | "local" | "mock" | "mock-fallback"`

## `POST /api/photo/finder` (Stateless)
- Multipart form-data: `suspicious` (image) and `original` (image).
- Compares both via pHash + ORB/SIFT alignment + SSIM diff map, then deletes both uploads immediately.
- Response: `{"match": true, "confidence": 0.0, "phash_distance": 0, "ssim": 0.0, "inliers": 0, "diff_map_url": "/api/photo/artifacts/finder/diff_....png"}`

## `POST /api/photo/evidence`
- JSON: `{"job_id": "..."}`
- Response: `application/pdf` Evidence Pack generated via `packages/photo/evidence` (`1930` & `cybercrime.gov.in` guidance + known limits).
