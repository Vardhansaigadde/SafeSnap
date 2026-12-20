# SafeSnap

**Protect a photo before sharing, enforce signed provenance policies in compliant editors, and screen extortion or scam messages without storing victim data.**

> **Honest Claim (`docs/CLAIMS.md`):** SafeSnap makes AI edits harder on **tested open-source editors** and reports exactly where protection holds or fails. Policy enforcement applies **only in compliant tools such as SafeSnap's own editor** (`Edit Lab`). It does **not** prevent deepfakes, does **not** block ChatGPT/Gemini or other closed models, and provenance/fingerprint matches provide supporting evidence and confidence—not legal proof.

---

## What SafeSnap Does

1. **Photo Shield (`Upload` & `Camera`):**
   - Strips EXIF, GPS, and embedded device metadata and normalizes uploads to 512–768 px PNG.
   - Applies adversarial protection (Modal T4 GPU with `runwayml/stable-diffusion-inpainting`, or local mock worker when `USE_MOCK_WORKER=true`).
   - Embeds a **32-bit DCT blind watermark ID** (with CRC-8), signs a canonical JSON **protection policy** using **Ed25519** (`SafeSnap-Policy` PNG text chunk), hashes the final PNG (`SHA-256`), and attaches an RFC 3161 or labelled fallback server timestamp.
   - Displays Original vs. Protected side by side with protected PNG download.

2. **Policy Verifier & Edit Lab (`Verify` & `Edit Lab`):**
   - Verifies images using a 3-stage fallback pipeline:
     1. **Embedded Manifest** (`valid` / `invalid` on tampering, wrong key, or expiry)
     2. **32-bit DCT Watermark ID** lookup in local gitignored SQLite registry (`recovered`)
     3. **64-bit pHash Fingerprint** lookup (`probable`, configurable via `SAFESNAP_PHASH_THRESHOLD` and `SAFESNAP_FINGERPRINT_FALLBACK`)
   - **Edit Lab Gate:** Automatically checks protection status on upload (`Protected` vs. `Original`). Protected images are refused before running any image editor (`"Editing restricted. This photo is protected by its owner."`); unprotected original images run the prompt-based editor.

3. **Scam Check (`Check`, `Result`, & `Family Card`):**
   - Screens pasted SMS/WhatsApp messages, uploaded screenshots (`/api/scam/ocr`), and uploaded call recordings (`/api/scam/transcribe`) across English, Telugu, and Hindi (`EN / TE / HI`).
   - Scores manipulation pressure (`0–100`), highlights trigger phrases, maps detected patterns to 5 YAML playbooks (`digital_arrest`, `job`, `blackmail`, `kyc`, `upi_qr`), and adapts action steps when **"Already paid"** is toggled (`1930` freeze first, `cybercrime.gov.in`, and `Chakshu`).

---

## Architecture & Directory Structure

```text
safesnap/
├── apps/
│   ├── api/                      # FastAPI application (main.py, config.py)
│   │   ├── models/               # Pydantic contracts (common, photo_schemas, editlab_schemas, scam_schemas)
│   │   ├── routes/               # health, photo/{protect,jobs,report,finder,evidence,verify,edit}, editlab, scam/*
│   │   └── services/             # EXIF stripping, resize, TTL cleanup, Modal/mock worker client, OCR, STT
│   └── web/                      # React 19 + Vite + Tailwind UI (EN / TE / HI)
│       └── src/
│           ├── app/              # AppShell, HomeScreen, router, DemoModeBanner, PrivacySheet, LimitsFooter
│           ├── photo/            # UploadPage, CameraPage, VerifyPage, EditLabPage + policy components
│           ├── scam/             # CheckPage, ResultPage, PressureMeter, HighlightedText, PlaybookCard, FamilyCard
│           └── shared/           # apiClient, i18n, claims, env, StateNotice, generated api-types.ts
├── packages/
│   ├── photo/
│   │   ├── provenance/           # policy.py, signing.py, registry.py, manifest_embed.py, watermark_id.py, verify.py, timestamp.py
│   │   ├── sourcefinder/         # pHash, ORB/SIFT alignment, SSIM diff map
│   │   ├── evaluation/           # PSNR, SSIM, LPIPS, CLIP & Strong/Partial/Weak grading
│   │   └── evidence/             # ReportLab PDF generator
│   └── scam/
│       ├── engine/               # Rule engine + optional LLM + fallback
│       ├── eval/                 # Accuracy evaluator & sample_testset.jsonl
│       ├── playbooks/            # digital_arrest.yaml, job.yaml, blackmail.yaml, kyc.yaml, upi_qr.yaml
│       ├── ocr/                  # Tesseract / EasyOCR wrapper
│       ├── stt/                  # Whisper / faster-whisper wrapper
│       └── family_card/          # Family safety card template
├── workers/gpu/                  # Modal GPU app (modal_app.py), protect/, edit_lab/, thresholds.yaml
├── scripts/                      # dev.sh, gen_keys.py, robustness.py, contract_check.py, check_secrets.sh
├── docs/                         # Detailed technical, API, privacy, claims, and demo documentation
└── tests/                        # Unit & integration tests (photo/, scam/, integration/)
```

---

## Setup & Running Locally

### Prerequisites
- Python **3.11+**
- Node.js **20+** and `npm`

### 1. Backend Setup (FastAPI on `127.0.0.1:8765`)

```bash
cd safesnap
python -m venv .venv
```

Activate the virtual environment:
- **Windows PowerShell:** `.\.venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source .venv/bin/activate`

Install packages and prepare `.env`:
```bash
pip install -r apps/api/requirements.txt pytest
pip install -e .
cp .env.example .env
```

Optional — generate a persistent local Ed25519 keypair outside git (otherwise an ephemeral keypair is generated in `SAFESNAP_DATA_DIR`):
```bash
python scripts/gen_keys.py --out-dir keys
```

Start the API server:
```bash
uvicorn apps.api.main:app --host 127.0.0.1 --port 8765 --reload
```
- Health check: `http://127.0.0.1:8765/api/health`
- Interactive OpenAPI / Swagger UI: `http://127.0.0.1:8765/docs`

### 2. Frontend Setup (React + Vite on `127.0.0.1:5173`)

```bash
cd safesnap/apps/web
npm install
cp .env.example .env
npm run dev
```
Open `http://127.0.0.1:5173/` in your browser. Vite proxies `/api/*` requests to `http://127.0.0.1:8765`.

---

## Environment Configuration (`.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `USE_MOCK_WORKER` | `true` | `true` uses local mock protection/editor/OCR/STT fallbacks; `false` calls Modal/real engines |
| `MODAL_TOKEN_ID` / `MODAL_TOKEN_SECRET` / `MODAL_WORKER_URL` | `""` | Modal T4 GPU worker credentials & endpoint (`workers/gpu/modal_app.py`) |
| `LLM_API_KEY` | `""` | Optional LLM key for Scam Shield (rules-only fallback stays active if unset) |
| `RFC3161_TSA_URL` | `https://freetsa.org/tsr` | Public TSA for cryptographic timestamps (falls back to labelled server Ed25519 signature) |
| `MAX_UPLOAD_MB` | `10` | Maximum image/audio upload size in MB |
| `UPLOAD_TTL_SECONDS` | `60` | Retention limit before uploaded temp files and artifacts are deleted |
| `SAFESNAP_POLICY_PRIVATE_KEY_PATH` / `PUBLIC_KEY_PATH` | `""` | Optional filesystem paths to Ed25519 `.pem` keys (never committed) |
| `SAFESNAP_POLICY_REGISTRY_PATH` | `""` | Optional path to local SQLite policy registry (`*.db`, gitignored) |
| `SAFESNAP_POLICY_TTL_DAYS` | `365` | Policy expiration duration in days |
| `SAFESNAP_PHASH_THRESHOLD` | `10` | Maximum Hamming distance (out of 64 bits) for pHash fingerprint fallback |
| `SAFESNAP_FINGERPRINT_FALLBACK` | `true` | Enables/disables Stage-3 pHash fingerprint matching during verification & Edit Lab detect |

---

## Tests, Benchmarks & Quality Checks

### Backend & Packages
```bash
# Run all 32 unit & integration tests
pytest tests packages/photo/evaluation/tests packages/photo/evidence/tests packages/scam/engine/tests packages/scam/eval/tests packages/scam/playbooks/tests -v

# Verify all 13 OpenAPI contract routes
python scripts/contract_check.py

# Check that no .env, private keys, DBs, weights, or secrets are tracked
bash scripts/check_secrets.sh
```

### Evaluation & Robustness Benchmarks
```bash
# Measure watermark & policy survival across JPEG 95/85/75, 50% resize, 5% crop, screenshot
python -m scripts.robustness --json

# Evaluate Scam Shield rules-only verdict & playbook accuracy on sample_testset.jsonl
python -m packages.scam.eval.evaluate_accuracy
```

### Frontend
```bash
cd apps/web
npm test       # 17 test files, 60 unit/component tests
npm run build  # Production Vite build
```

---

## Measured Limits & Known Trade-Offs

- **Commercial vs. Compliant Editors (`docs/COMMERCIAL_TESTS.md`):** Closed commercial tools (ChatGPT, Gemini) ignore SafeSnap manifests and open-source perturbations. SafeSnap's protection and policy enforcement only stop edits inside compliant editors such as **SafeSnap Edit Lab**.
- **Watermark & Compression Robustness (`scripts/robustness.py`):** The 32-bit DCT watermark recovers at **100% decode rate** after `jpeg95`, `jpeg85`, `jpeg75`, and `resize50` (50% resize). Geometric crops (`crop5`) and simulated screenshots break DCT bit extraction and fall back to pHash (`probable` match via `fingerprint`).
- **pHash False-Positive Trade-Off:** When `SAFESNAP_FINGERPRINT_FALLBACK=true`, uploading the **unprotected original** copy of a protected photo can match the registered pHash as `probable` (`method="fingerprint"`). Set `SAFESNAP_FINGERPRINT_FALLBACK=false` when strict manifest/watermark-only detection is required.
- **Safety & Privacy Rules:** Only upload consenting test photos and harmless prompts. Uploads are deleted automatically after processing; never commit `.env`, `.pem`, `.key`, `.db`, or model weight files.

---

## Team Ownership

| Role | Owned Areas |
|---|---|
| **A — ML / GPU Lead** | `workers/gpu`, `packages/photo/evaluation`, `packages/scam/{engine,eval}` |
| **B — Backend & Provenance Lead** | `apps/api`, `packages/photo/{provenance,sourcefinder}`, `packages/scam/{ocr,stt}`, `pyproject.toml`, `docs/PRIVACY.md`, `scripts/` |
| **C — Frontend & Content Lead** | `apps/web`, `packages/photo/evidence`, `packages/scam/{playbooks,family_card}`, `docs/CLAIMS.md`, `docs/DEMO_SCRIPT.md` |

See [`docs/LICENCES.md`](docs/LICENCES.md) for third-party licence details and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for deep technical documentation.
