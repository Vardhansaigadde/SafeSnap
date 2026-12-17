# SafeSnap Privacy Policy (Engineering Commitments)

Owned by **Member B (Backend)**.

## 1. No Originals Stored (Stateless Source Finder)
- `POST /api/photo/finder` is **stateless**: the user supplies both `suspicious` and `original` images in the request.
- SafeSnap does **not** retain a database or gallery of user original photos for cross-user matching.

## 2. Metadata Stripping First
- Every uploaded image entering `POST /api/photo/protect` has EXIF, GPS coordinates, XMP, and embedded device metadata stripped and pixel data normalized before downstream processing.

## 3. Timed Deletion of Uploads & Temporary Files
- Raw uploaded files (photo protect uploads, Source Finder pair uploads, OCR screenshots, and STT audio recordings) are deleted immediately after extraction/normalization or within `UPLOAD_TTL_SECONDS` (default `60` seconds) via `CleanupScheduler`.
- Temporary job artifacts are also scheduled for timed deletion after `UPLOAD_TTL_SECONDS`.

## 4. No Content Logging
- Request logs and error payloads never log raw image bytes, audio waveforms, OCR transcripts, or user messages.
