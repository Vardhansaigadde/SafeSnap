# SafeSnap — 3-Minute Demo Script (Member C Lead)

> **Honest framing rule (see `docs/CLAIMS.md`):**
> Always say SafeSnap *"makes AI edits harder on tested open-source editors and reports where protection fails."*
> Never say *"prevents deepfakes"*, *"blocks ChatGPT/Gemini"*, *"100% safe"*, or *"legal proof"*.

---

## Pre-Demo Checklist (2 Minutes Before Presenting)
1. Start the frontend: `npm --prefix safesnap/apps/web run dev`.
2. Start the backend API (`uvicorn apps.api.main:app` in `safesnap/`) if running live; otherwise verify **View Sample Report**, **View Sample Match**, and **Scam Check** demo presets work offline.
3. Have a consenting test photo ready (and any precomputed edit comparisons from Member A in `data/photo/results/`).
4. Have the backup demo video open in another window in case Wi-Fi, GPU, or camera permissions fail.

---

## Minute-by-Minute Walkthrough (3:00 Total)

### 0:00 – 0:45 | 1. Photo Tab — Protect & Open the Report
- **Screen:** `Photo` → `Upload` (or `Camera`), plus point out the `EN / HI / TE` language toggle in the header.
- **Action:**
  1. Upload a consenting photo (or capture one on **Camera**) and click **Protect Photo** (or **View Sample Report** offline).
  2. On **Report**, drag the **Before/After Slider** between Original and Protected, then point out `PSNR`, `SSIM`, SHA-256 hashes, and the signed timestamp (*evidence, not legal proof*).

### 0:45 – 1:25 | 2. Side-by-Side Edits (Precomputed vs. Live)
- **Action:**
  1. Show Member A's original vs. protected edit results (`data/photo/results/`).
  2. Explicitly state which edit examples are **precomputed** and which steps ran **live**.

### 1:25 – 1:55 | 3. Honest Failure Case (JPEG 65 / 75 Compression)
- **Screen:** `Measured Edit-Resistance Tests` table on **Report** + the shared **Known Limits & Honest Scope** footer.
- **Action:**
  1. Point to the `jpeg75` / `resize` `fail` row, the `Partial` grade badge, and the honest-limits footer.
  2. Explain clearly that heavy compression, resizing, screenshots, and closed tools (ChatGPT, etc.) are outside what perturbation protects against.

### 1:55 – 2:30 | 4. Scam Tab — Check, Pressure Meter, "Have I Already Paid?" & Family Card
- **Screen:** Click **Scam** in the top two-tab navigation.
- **Action:**
  1. Note that **Photo** and **Scam** are completely separate modules connected only by the top navigation.
  2. Load **Fake Job Message** or **"Pay to Delete" Blackmail** (or show screenshot/recording upload), toggle **"Have I already paid or shared an OTP?"** on one run, and click **Analyze Risk**.
  3. On **Result**, show the **Pressure Meter** with highlighted trigger words, the **Playbook Card** (`Do This Now`), and click **Show family** on the **Family Card** (`1930`, `cybercrime.gov.in`, Chakshu).

### 2:30 – 3:00 | 5. Source Finder & Evidence Pack PDF
- **Screen:** Click **Photo** → **Source Finder**, then **Evidence**.
- **Action:**
  1. On **Source Finder**, test a suspicious image (or **View Sample Match**) to show confidence (*confidence, not proof*) and the difference map.
  2. Open **Evidence** (or click **Download Evidence PDF** on **Report**) and show the ReportLab PDF with hashes, timestamps, steps taken, and `1930` / `cybercrime.gov.in` guidance.
