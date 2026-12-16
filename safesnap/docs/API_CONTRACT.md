# API contract (change only with team agreement)

## POST /api/protect
Multipart upload: `file` (jpg/png).
API strips EXIF, resizes to 512-768 px, hashes the original, creates a job.
Response: `{ "job_id": "abc123", "status": "queued" }`

## GET /api/jobs/{job_id}
Response: `{ "job_id": "...", "status": "queued|running|done|failed", "report": <Report or null> }`

## Report shape
```json
{
  "job_id": "abc123",
  "hashes": {"original_sha256": "...", "protected_sha256": "..."},
  "timestamp": {"time": "2026-01-01T10:00:00Z", "signature": "..."},
  "invisibility": {"psnr": 0.0, "ssim": 0.0},
  "tests": [
    {"condition": "raw|jpeg95|jpeg85|jpeg75|resize",
     "model": "sd-inpaint", "prompt": "change the background to a beach",
     "edit_diff_ssim": 0.0, "clip_score": 0.0, "result": "pass|partial|fail"}
  ],
  "grade": "Strong|Partial|Weak",
  "images": {"original_url": "...", "protected_url": "...", "diff_map_url": "..."}
}
```

## POST /api/finder
Multipart: `suspicious` image. Response: `{ "match": true, "confidence": 0.0, "matched_original_id": "...", "diff_map_url": "..." }`

## POST /api/evidence
JSON: `{ "job_id": "..." }`. Response: PDF file.

## Grading rule (example, finalise after tests)
- Strong: edit disrupted at JPEG 95, 85 and 75
- Partial: disrupted in some conditions
- Weak: not disrupted in any
