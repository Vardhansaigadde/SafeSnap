# SafeSnap

**Protect a photo before sharing, enforce signed provenance policies in compliant editors, and screen extortion or scam messages without storing victim data.**

> **Honest Scope (`docs/CLAIMS.md`):** SafeSnap makes AI edits harder on **tested open-source editors** and reports where protection holds or fails. Policy enforcement applies **only in compliant tools such as SafeSnap's own Edit Lab** — closed commercial tools (such as ChatGPT or Gemini) do not honor embedded manifests or adversarial perturbations. SafeSnap does **not** prevent deepfakes and does **not** provide legal proof.

---

## Key Features

### 1. Photo Shield (`Upload` / `Camera`)
- **Metadata Removal:** Strips EXIF, GPS coordinates, and device tags and normalizes images to 512–768 px PNG before downstream processing.
- **Adversarial & Provenance Pipeline:** Applies open-source edit-disruption protection (PhotoGuard/Mist-style on Modal T4 GPU or local mock worker), embeds a 32-bit DCT blind watermark with CRC-8 (`packages/photo/provenance/watermark_id.py`), signs an Ed25519 policy manifest (`SafeSnap-Policy` PNG chunk), hashes the final PNG (`SHA-256`), and attaches an RFC 3161 or labelled local fallback timestamp.
- **Side-by-Side Result:** Upload from disk, capture with the browser webcam, or use mobile camera capture, then compare **Original** vs. **Protected** and download the protected PNG.

### 2. Edit Lab & Policy Verifier (`Verify` / `Edit Lab`)
- **3-Layer Detection (`manifest` → `watermark` → `fingerprint`):**
  1. Verifies the embedded Ed25519-signed PNG manifest (`valid` / `invalid`).
  2. Decodes the 32-bit DCT watermark ID and looks up the policy in a local gitignored SQLite registry (`recovered`).
  3. Falls back to perceptual hash (`pHash`) Hamming-distance matching (`probable`, configurable via `SAFESNAP_PHASH_THRESHOLD` and `SAFESNAP_FINGERPRINT_FALLBACK`).
- **Compliant Editor Gate:**
  - **Protected photos:** Editing is refused with `"Editing restricted. This photo is protected by its owner."` (`EDIT_RESTRICTED`, HTTP `403` on `/api/photo/edit` or `status: "protected"` on `/api/editlab/edit`) without running the image editor.
  - **Original photos:** Runs the editor with the user's prompt and returns the edited output (badged `Demo result` when `USE_MOCK_WORKER=true`).

### 3. Scam Check (`EN` / `TE` / `HI`)
- **Multimodal Input:** Paste SMS/WhatsApp text, upload chat screenshots (OCR), or upload call recordings (STT).
- **Coercion & Tactic Analysis:** Computes a 0–100 pressure meter, highlights manipulative phrases, and matches 5 Indian fraud playbooks (`digital_arrest`, `job`, `blackmail`, `kyc`, `upi_qr`).
- **Victim-First Action Plan:** Toggle **"Have I already paid or shared an OTP?"** to prioritize urgent `1930` cybercrime helpline steps, bank/UPI freeze guidance, `cybercrime.gov.in`, `Chakshu (sancharsaathi.gov.in/sfc)`, and a full-screen **Family Card**.

---

## Repository Layout

All application source code, packages, tests, and documentation live inside [`safesnap/`](safesnap/):

```text
safesnap/
├── apps/
│   ├── api/                 # FastAPI backend (/api/health, /api/photo/*, /api/editlab/*, /api/scam/*)
│   └── web/                 # React 19 + Vite + Tailwind frontend (EN / TE / HI)
├── packages/
│   ├── photo/
│   │   ├── provenance/      # Ed25519 policy signing, SQLite registry, PNG manifest, 32-bit DCT watermark, RFC 3161
│   │   ├── sourcefinder/    # Stateless pHash + ORB/SIFT + SSIM comparison
│   │   ├── evaluation/      # PSNR, SSIM, LPIPS, CLIP scoring & grading
│   │   └── evidence/        # ReportLab PDF Evidence Pack generator
│   └── scam/
│       ├── engine/          # Rule-based + optional LLM analyzer with rules fallback
│       ├── eval/            # Accuracy evaluation script & sample testset
│       ├── playbooks/       # YAML playbooks (digital_arrest, job, blackmail, kyc, upi_qr)
│       ├── ocr/             # Screenshot OCR service
│       ├── stt/             # Audio transcription service
│       └── family_card/     # Family safety card templates
├── workers/gpu/             # Modal T4 GPU runner, PhotoGuard/Mist wrapper, Edit Lab, thresholds.yaml
├── scripts/                 # dev.sh, gen_keys.py, robustness.py, contract_check.py, check_secrets.sh
├── docs/                    # Architecture, API contracts, privacy, licences, claims, demo script
└── tests/                   # Unit & integration tests (backend, policy gate, Edit Lab, API)
```

---

## Quick Start

### 1. Backend (FastAPI)

```bash
cd safesnap
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.\.venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source .venv/bin/activate`

Install dependencies and configure environment:
```bash
pip install -r apps/api/requirements.txt pytest
pip install -e .
cp .env.example .env
```

Start the API server (runs with `USE_MOCK_WORKER=true` by default for local demos):
```bash
uvicorn apps.api.main:app --host 127.0.0.1 --port 8765 --reload
```
- Health check: `http://127.0.0.1:8765/api/health`
- Interactive Swagger docs: `http://127.0.0.1:8765/docs`

### 2. Frontend (React + Vite)

In a separate terminal:
```bash
cd safesnap/apps/web
npm install
cp .env.example .env
npm run dev
```
Open `http://127.0.0.1:5173/`. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8765`.

---

## Verification & Benchmarks

Run all automated checks from `safesnap/`:

```bash
# Python unit & integration tests (32 tests)
pytest tests packages/photo/evaluation/tests packages/photo/evidence/tests packages/scam/engine/tests packages/scam/eval/tests packages/scam/playbooks/tests -v

# OpenAPI route contract check (13 required routes)
python scripts/contract_check.py

# Watermark & policy robustness benchmark (JPEG 95/85/75, 50% resize, 5% crop, screenshot)
python -m scripts.robustness --json

# Scam engine accuracy benchmark (rules-only on sample_testset.jsonl)
python -m packages.scam.eval.evaluate_accuracy

# Secret & forbidden-file check
bash scripts/check_secrets.sh
```

Run frontend unit tests & production build from `safesnap/apps/web/`:
```bash
npm test      # 17 test files, 60 Vitest tests
npm run build # Vite production bundle
```

---

## Documentation Index

- **[Project README](safesnap/README.md)** — Full developer guide, environment config, and CLI tools
- **[System Architecture](safesnap/docs/ARCHITECTURE.md)** — End-to-end pipelines, crypto signing, registry schema, and Edit Lab flow
- **[Photo & Edit Lab API](safesnap/docs/API_PHOTO.md)** — `/api/photo/*` and `/api/editlab/*` endpoint contracts
- **[Scam Shield API](safesnap/docs/API_SCAM.md)** — `/api/scam/*` endpoint contracts
- **[Privacy Commitments](safesnap/docs/PRIVACY.md)** — Metadata stripping, timed cleanup (`UPLOAD_TTL_SECONDS`), and zero victim storage
- **[Honest Claims Policy](safesnap/docs/CLAIMS.md)** — Allowed/disallowed phrasing and known technical limits
- **[Commercial Editor Tests](safesnap/docs/COMMERCIAL_TESTS.md)** — Honest comparison of ChatGPT, Gemini, and SafeSnap Edit Lab
- **[Licences](safesnap/docs/LICENCES.md)** — Third-party models, weights, and library licences
- **[Demo Script](safesnap/docs/DEMO_SCRIPT.md)** — 3-minute guided walkthrough
