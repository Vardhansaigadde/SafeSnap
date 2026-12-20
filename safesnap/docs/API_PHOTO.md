# SafeSnap Photo API Contract (`/api/photo/*`)

Authoritative schemas live in `apps/api/models/photo_schemas.py`. All new v0.2 policy/evidence fields are **optional** for backward compatibility.

## `POST /api/photo/protect`
- Multipart form-data: `file` (`.jpg`, `.jpeg`, `.png`, max `MAX_UPLOAD_MB` = 10 MB).
- Enforced pipeline order:
  1. Strip EXIF/GPS & normalize to PNG (512–768 px), compute `original_sha256`, delete raw upload immediately.
  2. Protect image (Modal/local/mock worker).
  3. Embed 32-bit `watermark_id` (DCT blind watermark with CRC-8).
  4. Sign protection policy (`{version, policy:{ai_editing, ai_training}, fingerprint, created, expires_at, key_id}`) with Ed25519 over canonical JSON, store metadata in gitignored SQLite registry (never photos), and embed manifest in PNG text chunk.
  5. Hash the final PNG (`protected_sha256`) and issue RFC 3161 or labelled fallback timestamp.
- Response: `{"job_id": "<id>", "status": "queued"}`

## `GET /api/photo/jobs/{job_id}`
- Response: `{"job_id": "...", "status": "queued|running|done|failed", "report": <ReportSchema|null>, "error": <string|null>}`

## `GET /api/photo/report/{job_id}`
- Returns `ReportSchema` directly when `status == "done"`:
  - `hashes`: `{original_sha256, protected_sha256}` (hash of final watermarked + manifest PNG)
  - `timestamp`: `{time, signature, label, authority, is_rfc3161}`
  - `invisibility`: `{psnr, ssim}`
  - `tests`: list of `{condition, model, prompt, edit_diff_ssim, clip_score, result}`
  - `grade`: `"Strong" | "Partial" | "Weak"`
  - `images`: `{original_url, protected_url, diff_map_url}`
  - `worker_mode`: `"modal" | "local" | "mock" | "mock-fallback"`
  - Optional v0.2 fields: `policy_id`, `policy`, `robustness` (`[{condition, recovered, method, decode_rate, status}]`), `commercial_tests` (`[{tool, date, photo_id, prompt, original_result, protected_result, notes}]`)

## `POST /api/photo/verify`
- Multipart form-data: `file` (`.jpg`, `.jpeg`, `.png`). Deletes uploaded file immediately after inspection.
- Lookup order:
  1. Embedded PNG manifest (`SafeSnap-Policy`) + Ed25519 verification (`valid` or `invalid` if tampered/wrong key/expired)
  2. 32-bit DCT watermark ID lookup in policy registry (`recovered`)
  3. 64-bit pHash fingerprint lookup in policy registry (`probable`)
- Response:
  ```json
  {
    "status": "valid|recovered|probable|invalid|not_found",
    "method": "manifest|watermark|fingerprint|none",
    "confidence": 0.0,
    "policy": {},
    "policy_id": "",
    "notes": ""
  }
  ```

## `POST /api/photo/edit` (Compliant-Editor Gate)
- Multipart form-data: `file` (image), `prompt` (optional string).
- Runs `verify` before editing. Returns HTTP `403` refusal for `valid` or `recovered` policies with `ai_editing="notAllowed"`:
  ```json
  {"error": "EDIT_RESTRICTED", "message": "...", "policy_id": "..."}
  ```
- Returns `200` with `{"allowed": true, "status": "...", "policy_id": "...", "warning": "..."}` when allowed or `probable` (with warning).

## `POST /api/photo/finder` (Stateless)
- Multipart form-data: `suspicious` (image) and `original` (image).
- Compares both via pHash + ORB/SIFT alignment + SSIM diff map, then deletes both uploads immediately.
- Response: `{"match": true, "confidence": 0.0, "phash_distance": 0, "ssim": 0.0, "inliers": 0, "diff_map_url": "/api/photo/artifacts/finder/diff_....png"}`

## `POST /api/photo/evidence`
- JSON: `{"job_id": "..."}`
- Response: `application/pdf` Evidence Pack generated via `packages/photo/evidence` (`1930` & `cybercrime.gov.in` guidance + known limits).

## `POST /api/editlab/detect` & `POST /api/editlab/edit` (Photo Shield Gate)
Authoritative schemas live in `apps/api/models/editlab_schemas.py`.
- `POST /api/editlab/detect`: Multipart `image` (or `file`). Runs the 3-layer policy verifier and maps `valid`/`recovered` (`ai_editing=notAllowed`) to `{"status": "protected", "method": "watermark", "confidence": ..., "policy_id": "..."}`, `probable` to `{"status": "protected", "method": "fingerprint", ...}` (controllable via `SAFESNAP_FINGERPRINT_FALLBACK`), and unprotected images to `{"status": "original", "method": "none", "confidence": 0.0}`.
- `POST /api/editlab/edit`: Multipart `image` (or `file`) + form field `prompt`. Checks protection first:
  - Protected: does **not** run the editor and returns `{"status": "protected", "message": "Editing restricted. This photo is protected by its owner.", "method": "...", "policy_id": "..."}`.
  - Original: runs the image editor (`workers/gpu/edit_lab` or local mock worker when `USE_MOCK_WORKER=true`, tagged `is_mock: true`, `label: "Demo result"`) and returns `{"status": "edited", "image": "/api/photo/artifacts/edits/editlab_....png", ...}`.
- Both routes immediately schedule uploaded temp files for deletion via `CleanupScheduler`.
