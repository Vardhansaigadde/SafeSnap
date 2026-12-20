# SafeSnap Privacy Policy (Engineering Commitments)

Owned by **Member B (Backend)**.

## 1. No Originals Stored (Stateless Source Finder)
- `POST /api/photo/finder` is **stateless**: the user supplies both `suspicious` and `original` images in the request.
- SafeSnap does **not** retain a database or gallery of user original photos for cross-user matching.

## 2. Policy Registry Contents (v0.2)
- The SQLite policy registry (`SAFESNAP_POLICY_REGISTRY_PATH`, gitignored `*.db`) stores **only**:
  - Signed policy metadata (`policy_id`, `version`, `policy` flags `ai_editing` / `ai_training`, `created`, `expires_at`, `key_id`, Ed25519 signature),
  - Short 32-bit `watermark_id` hex identifier,
  - 64-bit `pHash` perceptual fingerprint, and
  - Public key PEM for signature verification.
- The registry **never** stores user photos, raw pixel arrays, filenames, or private keys. Expired entries are excluded from active lookups and pruned.

## 3. Metadata Stripping First
- Every uploaded image entering `POST /api/photo/protect` has EXIF, GPS coordinates, XMP, and embedded device metadata stripped and pixel data normalized before downstream processing.

## 4. Timed Deletion of Uploads & Temporary Files
- Raw uploaded files (photo protect uploads, `/api/photo/verify` uploads, Source Finder pair uploads, OCR screenshots, and STT audio recordings) are deleted immediately after extraction/normalization or within `UPLOAD_TTL_SECONDS` (default `60` seconds) via `CleanupScheduler`.
- Temporary job artifacts are also scheduled for timed deletion after `UPLOAD_TTL_SECONDS`.

## 5. No Content Logging or Key Leakage
- Request logs and error payloads never log raw image bytes, audio waveforms, OCR transcripts, user messages, or Ed25519 private keys.
