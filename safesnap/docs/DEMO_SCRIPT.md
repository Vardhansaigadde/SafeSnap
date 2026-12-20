# SafeSnap — 3-Minute Demo Script (v0.2 Policy Layer)

> **Honest framing rule (see `docs/CLAIMS.md`):**
> Always say SafeSnap *"makes AI edits harder on tested open-source editors and reports where protection fails."*
> For the v0.2 policy layer, always say: *"Enforced only in compliant tools such as SafeSnap's own editor."*
> Never say *"prevents deepfakes"*, *"blocks ChatGPT/Gemini"*, *"100% safe"*, or *"legal proof"*.

---

## Pre-Demo Checklist (2 Minutes Before Presenting)
1. Start the backend API (`safesnap/.venv/Scripts/python.exe -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8765 --reload`).
2. Start the frontend (`npm --prefix safesnap/apps/web run dev`).
3. Have a consenting test photo ready (plus `scripts/robustness.py` results and `docs/COMMERCIAL_TESTS.md`).

---

## Minute-by-Minute Walkthrough (3:00 Total)

### 0:00 – 0:45 | 1. Photo Tab — Protect, Sign Policy & Open Report
- **Screen:** `Photo Protection` → `Upload` (or `Camera`), plus point out the `EN / TE / HI` language toggle.
- **Action:**
  1. Upload a consenting photo and click **Protect Photo**.
  2. On **Report**, drag the **Before/After Slider**, inspect `PSNR`, `SSIM`, SHA-256 hashes, signed timestamp, and the new **Protection Policy Card** (`ai_editing=notAllowed`, `ai_training=notAllowed`, Ed25519 `key_id`, `pHash`).

### 0:45 – 1:25 | 2. Honest Robustness & Commercial-Editor Log
- **Action:**
  1. Show **Measured Open-Source Edit Resistance** (`jpeg75` / `resize` `fail` row), **Watermark & Policy Robustness** table (32-bit watermark + pHash survival), and **Manual Commercial-Editor Test Log**.
  2. Explain clearly that commercial tools (ChatGPT, Gemini) ignore the manifest and perturbation, while SafeSnap's compliant editor enforces it.

### 1:25 – 2:10 | 3. Policy Verifier & Compliant Editor Gate
- **Screen:** `Photo Protection` → `Verify`.
- **Action:**
  1. Upload the protected PNG to show `VALID (Manifest Verified)`, then upload a metadata-stripped copy to show `RECOVERED (Watermark ID)` (or cropped copy for `PROBABLE` via pHash).
  2. Click **Test Compliant Editor Gate** to show the **"Editing restricted" (`EDIT_RESTRICTED`)** screen blocking edits on protected photos.

### 2:10 – 2:40 | 4. Scam Tab — Check, Pressure Meter, "Have I Already Paid?" & Family Card
- **Screen:** Switch to **Scam Check**.
- **Action:**
  1. Load a quick scenario (or upload screenshot OCR / call audio STT), toggle **"Have I already paid?"**, and click **Check for Scam Signals**.
  2. Show the **Pressure Meter**, highlighted trigger tactics, **Playbook Card**, and **Show family** (`1930`, `cybercrime.gov.in`, Chakshu).

### 2:40 – 3:00 | 5. Source Finder & Evidence Pack PDF
- **Screen:** `Photo Protection` → `Source Finder` & **Download Evidence PDF**.
- **Action:**
  1. Compare a suspicious image + original image statelessly to show confidence (*confidence, not proof*) and difference map.
  2. Download the **Evidence Pack PDF** containing hashes, timestamps, test summary, and `1930` / `cybercrime.gov.in` guidance.
