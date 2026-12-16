# SafeSnap (working name)

**Protect a photo before it's shared, prove which version is the original, and guide the victim if it's misused.**

> Honest claim: SafeSnap makes AI edits harder on *tested open-source editors* and reports exactly where protection holds or fails. It does **not** prevent deepfakes and does **not** block ChatGPT or other closed tools.

## The three stages
1. **Protect** - strip location data, resize to 512-768 px, apply experimental PhotoGuard/Mist-style protection.
2. **Prove** - invisible watermark, SHA-256 hash, signed timestamp.
3. **Respond** - Source Finder (match a suspicious image to your original, highlight changes) and an Evidence Pack PDF with 1930 / cybercrime.gov.in guidance.

Later: **Scam Shield** playbooks (digital arrest, KYC, UPI/QR, jobs, image blackmail).

## Architecture
- `apps/web` - React + Vite frontend (upload, camera, before/after slider, Protection Report)
- `apps/api` - FastAPI backend (EXIF strip, resize, jobs)
- `workers/gpu` - protection + Edit Lab (Kaggle for dev, Modal for demo)
- `packages/provenance` - hash, watermark, timestamp
- `packages/sourcefinder` - OpenCV matching + difference map
- `packages/evaluation` - PSNR, SSIM, LPIPS, CLIP, grading
- `packages/evidence` - PDF generator (ReportLab)
- `scamshield` - playbooks, OCR, speech-to-text, family card (phase 3)

## Who does what
| Member | Owns | Task file |
|---|---|---|
| A - ML/GPU lead | `workers/gpu`, `packages/evaluation` | [docs/TASKS_A_ML.md](docs/TASKS_A_ML.md) |
| B - Backend lead | `apps/api`, `packages/provenance`, `packages/sourcefinder` | [docs/TASKS_B_BACKEND.md](docs/TASKS_B_BACKEND.md) |
| C - Frontend and content lead | `apps/web`, `packages/evidence`, `scamshield` | [docs/TASKS_C_FRONTEND.md](docs/TASKS_C_FRONTEND.md) |

Read first: [docs/CLAIMS.md](docs/CLAIMS.md), [docs/API_CONTRACT.md](docs/API_CONTRACT.md), [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md).

## Rules
- Only consenting photos and harmless edits.
- Delete uploads after processing.
- Never say "prevents deepfakes".
- Check licences before using any research code or model weights (see docs/LICENCES.md).
