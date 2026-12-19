# SafeSnap Scam Shield API Contract (`/api/scam/*`)

Authoritative schemas live in `apps/api/models/scam_schemas.py`.

## `POST /api/scam/analyze`
- JSON request:
  ```json
  {
    "text": "...",
    "language": "auto",
    "source": "text|ocr|stt",
    "already_paid": false
  }
  ```
- Pipeline: runs Member A's `packages.scam.engine.analyze_scam` (rules + optional LLM) combined with Member C's YAML playbooks (`digital_arrest`, `job`, `blackmail`, `kyc`, `upi_qr`).
- JSON response includes:
  - Core summary: `category`, `pressure_score` (0–100), `risk_level` (`low|medium|high`), `signals`, `do_this_now`, `helpline`, `engine`, `is_mock`
  - Rich UI fields: `flagged`, `already_paid`, `input_text`, `explanation`, `tactics`, `matched_playbooks` (`actions` prioritized for `1930` freeze when `already_paid: true`), `actions`, `report_routes`, `no_red_flags_note`.

## `POST /api/scam/ocr`
- Multipart form-data: `file` (JPG/PNG screenshot), `language` (`auto|en|hi|te`).
- Extracts text via Tesseract/EasyOCR (or mock fallback when `USE_MOCK_WORKER=true`), deletes upload via `CleanupScheduler`.
- Response: `{"text": "...", "language": "...", "engine": "...", "is_mock": false}`

## `POST /api/scam/transcribe`
- Multipart form-data: `file` (`.wav`, `.mp3`, `.m4a`, `.ogg`, `.webm`), `language` (`auto|en|hi|te`).
- Transcribes via faster-whisper/whisper (or mock fallback when `USE_MOCK_WORKER=true`), deletes upload via `CleanupScheduler`.
- Response: `{"text": "...", "language": "...", "engine": "...", "is_mock": false}`
