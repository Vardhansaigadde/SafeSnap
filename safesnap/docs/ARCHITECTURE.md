# SafeSnap System Architecture & Technical Documentation

This document describes the end-to-end architecture, cryptographic policy layer, Edit Lab compliant gate, Scam Shield pipeline, and privacy controls implemented across SafeSnap.

---

## 1. High-Level Architecture

```text
+-------------------------------------------------------------------+
|                   React 19 + Vite UI (apps/web)                   |
|   Modules: Home | Photo (Upload, Camera, Verify, Edit Lab) | Scam |
|   Languages: EN / TE / HI         API Proxy: /api -> :8765        |
+---------------------------------+---------------------------------+
                                  | HTTP (JSON & Multipart)
                                  v
+-------------------------------------------------------------------+
|                    FastAPI Backend (apps/api)                     |
|  - /api/health                                                    |
|  - /api/photo/{protect, jobs, report, verify, edit, finder, ...}  |
|  - /api/editlab/{detect, edit}                                    |
|  - /api/scam/{analyze, ocr, transcribe}                           |
+--------+-------------------------+-----------------------+--------+
         |                         |                       |
         v                         v                       v
+-----------------+     +--------------------+     +----------------+
| packages/photo/ |     | workers/gpu/       |     | packages/scam/ |
| - provenance    |     | - modal_app.py     |     | - engine       |
| - evaluation    |     | - protect/         |     | - playbooks    |
| - sourcefinder  |     | - edit_lab/        |     | - ocr / stt    |
| - evidence      |     | - thresholds.yaml  |     | - family_card  |
+-----------------+     +--------------------+     +----------------+
```

---

## 2. Photo Protection & v0.2 Provenance Pipeline

Implemented in `apps/api/services/photo/pipeline.py`, `apps/api/routes/photo/protect.py`, and `packages/photo/provenance/`:

1. **Upload Validation & Cleanup Scheduling:**
   - Enforces file type (`image/jpeg`, `image/png`), payload size (`MAX_UPLOAD_MB=10`), and Pillow image verification (`Image.verify()`).
   - Schedules automatic temporary file deletion after `UPLOAD_TTL_SECONDS` (`60s` default) via `CleanupScheduler`.
2. **EXIF & Metadata Stripping (`exif_strip.py`, `resize.py`):**
   - Strips EXIF, GPS, and embedded metadata and normalizes dimensions to 512–768 px PNG.
   - Computes `original_sha256` from the normalized original PNG and immediately deletes the raw upload.
3. **Adversarial Perturbation (`worker_client.py`):**
   - `USE_MOCK_WORKER=false` invokes the Modal GPU worker (`workers/gpu/modal_app.py` running `runwayml/stable-diffusion-inpainting` with `eps=12/255`, `steps=50` per `workers/gpu/thresholds.yaml`).
   - `USE_MOCK_WORKER=true` runs the deterministic local mock fallback cleanly without GPU hardware.
4. **32-Bit Blind Watermark (`watermark_id.py`):**
   - Derives a 32-bit `watermark_id` from `policy_id` and embeds it + an 8-bit CRC (40 bits total) into DCT coefficients using a 12-bit block repetition payload.
5. **Ed25519 Policy Signing & Registry (`policy.py`, `signing.py`, `registry.py`, `manifest_embed.py`):**
   - Computes the 64-bit `pHash` of the watermarked image.
   - Creates a canonical JSON policy object:
     ```json
     {
       "version": "0.2",
       "policy_id": "pol_...",
       "policy": { "ai_editing": "notAllowed", "ai_training": "notAllowed" },
       "fingerprint": "<16-hex-phash>",
       "created": "2026-...",
       "expires_at": "2027-...",
       "key_id": "safesnap-local-ed25519-v1"
     }
     ```
   - Signs canonical JSON (`sort_keys=True, separators=(",", ":")`) using Ed25519 (`cryptography`).
   - Stores **only** `{policy_id, watermark_id, pHash, signed payload, signature, public_key_pem, expires_at}` in the local gitignored SQLite registry (`PolicyRegistry`) — never photos or raw pixel arrays.
   - Embeds the signed bundle into the PNG `tEXt` chunk under `SafeSnap-Policy`.
6. **Final Hash & Timestamp (`timestamp.py`):**
   - Computes `protected_sha256` on the final watermarked + manifest-embedded PNG bytes.
   - Requests an RFC 3161 timestamp from `RFC3161_TSA_URL`, or falls back to a clearly labelled local server signature (`"server timestamp (weak evidence)"`, `is_rfc3161=false`).

---

## 3. 3-Layer Verification & Compliant Edit Lab Gate

Implemented in `packages/photo/provenance/verify.py`, `apps/api/routes/photo/verify.py`, `apps/api/routes/photo/edit.py`, `apps/api/routes/editlab.py`, and `workers/gpu/edit_lab/editor.py`.

### Verification Lookup Order (`verify_image`)
1. **Layer 1 — Embedded PNG Manifest (`manifest`):** Reads `SafeSnap-Policy`, verifies the Ed25519 signature against known public keys, and checks expiration.
   - Returns `valid` (confidence `1.0`) if verified and unexpired.
   - Returns `invalid` (confidence `0.0`) immediately if the manifest is tampered, expired, or signed by an unknown key.
2. **Layer 2 — 32-Bit Watermark Registry Lookup (`watermark`):** Runs when metadata is stripped (`jpeg` re-save, PNG re-encode, 50% resize). Decodes the 32-bit DCT watermark ID and validates CRC-8 against `PolicyRegistry`.
   - Returns `recovered` (confidence based on bit accuracy, typically `1.0` when intact).
3. **Layer 3 — Perceptual Hash Fallback (`fingerprint`):** Enabled when `SAFESNAP_FINGERPRINT_FALLBACK=true`. Computes the 64-bit `pHash` and checks the registry within `SAFESNAP_PHASH_THRESHOLD` (default `10`).
   - Returns `probable` with lower confidence (`<= 0.85`).
   - **Trade-off Note:** Because `pHash` measures visual similarity rather than perturbation presence, uploading the unprotected original photo of a protected image can also yield a `probable` match. Disable `SAFESNAP_FINGERPRINT_FALLBACK=false` when strict manifest/watermark matching is needed.

### Edit Lab Detection & Editing Endpoints
- `POST /api/editlab/detect` returns `{status: "protected"|"original", method: "watermark"|"fingerprint"|"none", confidence, policy_id, notes}`.
- `POST /api/editlab/edit` checks protection before running the editor:
  - If `protected`: does **not** invoke the editor and returns `{status: "protected", message: "Editing restricted. This photo is protected by its owner.", method, policy_id}`.
  - If `original`: invokes the GPU/local editor (`workers/gpu/edit_lab`) or mock editor (when `USE_MOCK_WORKER=true`, tagged `edit_mode: "mock"`, `is_mock: true`, `label: "Demo result"`).
- `POST /api/photo/edit` enforces the strict compliant gate (`HTTP 403 {"error": "EDIT_RESTRICTED", ...}` for `valid`/`recovered`, warning on `probable`).

---

## 4. Scam Shield Architecture

Implemented in `apps/api/routes/scam/*` and `packages/scam/`:

- **Multimodal Extraction:**
  - `POST /api/scam/ocr`: Extracts text from JPG/PNG chat screenshots via `ocr_service.py` (Tesseract/EasyOCR or mock fallback).
  - `POST /api/scam/transcribe`: Transcribes audio calls (`.wav`, `.mp3`, `.m4a`, `.ogg`, `.webm`) via `stt_service.py` (Whisper/faster-whisper or mock fallback).
- **Analysis Engine (`packages/scam/engine/`):**
  - Combines deterministic signal scoring (`0–100` pressure score, risk levels `none`/`low`/`medium`/`high`/`critical`) with optional LLM analysis and automatic rules-only fallback when `LLM_API_KEY` is absent.
  - Matches 5 structured playbooks in `packages/scam/playbooks/*.yaml`:
    - `digital_arrest.yaml`
    - `job.yaml`
    - `blackmail.yaml`
    - `kyc.yaml`
    - `upi_qr.yaml`
- **Already-Paid Priority Switching:**
  - Setting `already_paid: true` reorders playbook actions and report buttons to prioritize calling **1930** immediately to attempt fund freezes, preserving UTR/transaction receipts, and filing on **cybercrime.gov.in** / **Chakshu (`sancharsaathi.gov.in/sfc`)**.

---

## 5. Evaluation Metrics & Thresholds

- **Photo ML Thresholds (`workers/gpu/thresholds.yaml`):** Fixed prior to final evaluation (`eps=12/255`, `step_size=2/255`, `steps=50`, `target_size=512`, `pass_ssim_threshold=0.70`, `partial_ssim_threshold=0.85`).
- **Watermark Robustness (`scripts/robustness.py`):** Verified decode rates:
  - `jpeg95`, `jpeg85`, `jpeg75`, `resize50`: `1.00` (`recovered` via `watermark`).
  - `crop5` (5% crop) & simulated `screenshot`: `0.00` watermark decode -> recovered as `probable` (`0.77` / `0.74` confidence) via `fingerprint` fallback.
- **Scam Eval (`packages/scam/eval/evaluate_accuracy.py`):** `1.0` verdict and `1.0` playbook accuracy in rules-only mode on the 10-item `sample_testset.jsonl`.

---

## 6. Privacy & Security Controls

- **Zero Victim / Photo Persistence:** Raw uploads are deleted via `CleanupScheduler`, OCR/STT transcripts and user messages are processed statelessly, and `PolicyRegistry` stores only cryptographic metadata, 32-bit watermark IDs, and perceptual hashes.
- **Secret Hygiene:** Ed25519 keys are loaded only from environment file paths (`SAFESNAP_POLICY_PRIVATE_KEY_PATH` / `PUBLIC_KEY_PATH`) or ephemeral local data directories; `.gitignore` and `scripts/check_secrets.sh` block commits containing `.env`, `.pem`, `.key`, `.db`, `.sqlite*`, or model weights.
