# SafeSnap (working name)

**Protect a photo before it's shared, prove which version is the original, and guide the victim if it's misused.**

> Honest claim: SafeSnap makes AI edits harder on *tested open-source editors* and reports exactly where protection holds or fails. It does **not** prevent deepfakes and does **not** block ChatGPT or other closed tools.

## The three stages
1. **Protect** - strip location data, resize to 512-768 px, apply experimental PhotoGuard/Mist-style protection.
2. **Prove** - invisible watermark, SHA-256 hash of final PNG, RFC 3161 timestamp (with labelled server fallback).
3. **Respond** - stateless Source Finder (compare suspicious + original images, highlight changes), Evidence Pack PDF with 1930 / cybercrime.gov.in guidance, and **Scam Shield** (OCR/STT + scam analysis).

## Architecture
- `apps/web` - React + Vite frontend
- `apps/api` - FastAPI backend (`/api/health`, `/api/photo/*`, `/api/scam/*`)
- `workers/gpu` - protection + Edit Lab (Kaggle for dev, Modal for demo)
- `packages/photo/provenance` - hash, invisible watermark, RFC 3161 + labelled fallback timestamp
- `packages/photo/sourcefinder` - stateless pHash + ORB/SIFT matching + SSIM difference map
- `packages/photo/evaluation` - PSNR, SSIM, LPIPS, CLIP, grading
- `packages/photo/evidence` - PDF generator (ReportLab)
- `packages/scam/{engine,eval,playbooks,ocr,stt,family_card}` - Scam Shield

## Setup & Run Locally (Backend)

```bash
cd safesnap
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r apps/api/requirements.txt pytest
pip install -e .
cp .env.example .env
```

Start the API server:
```bash
uvicorn apps.api.main:app --host 127.0.0.1 --port 8765 --reload
```

Verify health and interactive docs:
- Health: `http://127.0.0.1:8765/api/health`
- Swagger UI: `http://127.0.0.1:8765/docs`

Run tests and contract/secret checks:
```bash
pytest -v
python scripts/contract_check.py
bash scripts/check_secrets.sh
```

## Who does what
| Member | Owns |
|---|---|
| A - ML/GPU lead | `workers/gpu`, `packages/photo/evaluation`, `packages/scam/{engine,eval}` |
| B - Backend lead | `apps/api`, `packages/photo/{provenance,sourcefinder}`, `packages/scam/{ocr,stt}`, `pyproject.toml`, `docs/PRIVACY.md`, `scripts/` |
| C - Frontend and content lead | `apps/web`, `packages/photo/evidence`, `packages/scam/{playbooks,family_card}`, `docs/CLAIMS.md`, `docs/DEMO_SCRIPT.md` |

## Rules
- Only consenting photos and harmless edits.
- Delete uploads after processing (`UPLOAD_TTL_SECONDS`).
- Never say "prevents deepfakes".
- Check licences before using any research code or model weights (see `docs/LICENCES.md`).
