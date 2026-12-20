# SafeSnap — 3-Minute Demo Script (v0.2 Policy Layer)

> **Honest framing rule (see `docs/CLAIMS.md`):**
> Always say SafeSnap *"makes AI edits harder on tested open-source editors and reports where protection fails."*
> For the v0.2 policy layer, always say: *"Enforced only in compliant tools such as SafeSnap's own editor."*
> Never say *"prevents deepfakes"*, *"blocks ChatGPT/Gemini"*, *"100% safe"*, or *"legal proof"*.

---

## Pre-Demo Checklist (2 Minutes Before Presenting)
1. Start the backend API (`cd safesnap && .\.venv\Scripts\python.exe -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8765 --reload`).
2. Start the frontend (`cd safesnap/apps/web && npm run dev -- --host 127.0.0.1 --port 5173`).
3. Have a consenting test photo ready (plus `scripts/robustness.py` results and `docs/COMMERCIAL_TESTS.md`).

---

## Minute-by-Minute Walkthrough (3:00 Total)

### 0:00 – 0:50 | 1. Photo Protection — Protect & Download PNG
- **Screen:** `Photo Protection` → `Upload` (or `Camera`), plus highlight the `EN / TE / HI` language toggle and bottom `Known Limits` footer.
- **Action:**
  1. Upload or capture a consenting photo and click **Protect Photo**.
  2. Show **Original vs. Protected** side by side and download the protected PNG (which now carries stripped EXIF, a 32-bit DCT watermark ID, an Ed25519-signed `SafeSnap-Policy` manifest, and an RFC 3161 or labelled fallback timestamp).

### 0:50 – 1:45 | 2. Edit Lab — Original vs. Protected Enforcement
- **Screen:** `Photo Protection` → `Edit Lab` (or click **Test in Edit Lab**).
- **Action:**
  1. Load an **Original** photo, confirm the **Original** label, enter a prompt (e.g., `"change the background to a beach"`), and click **Generate** to display the edited image.
  2. Load the **Protected** copy, confirm the **Protected** label, click **Generate**, and show that the compliant editor refuses execution (`"Editing restricted. This photo is protected by its owner."`).
  3. Point out the explicit scope note: `"Demo of a cooperating editor. Other tools do not check this."` (`docs/COMMERCIAL_TESTS.md`).

### 1:45 – 2:25 | 3. Policy Verifier (`Verify`) & Honest Robustness
- **Screen:** `Photo Protection` → `Verify`.
- **Action:**
  1. Verify the protected PNG (`VALID (Manifest Verified)`), a metadata-stripped copy (`RECOVERED (Watermark ID)`), or a cropped copy (`PROBABLE (pHash Fingerprint)`).
  2. Click **Test Compliant Editor Gate** to show the `EDIT_RESTRICTED` refusal screen (`policy_id`, `ai_editing=notAllowed`).

### 2:25 – 3:00 | 4. Scam Check — Pressure Meter, "Have I Already Paid?" & Family Card
- **Screen:** Switch to **Scam Check**.
- **Action:**
  1. Select a quick scenario (or upload screenshot OCR / call audio STT), toggle **"Have I already paid?"**, and click **Check for Scam Signals**.
  2. Show the **Pressure Meter**, highlighted tactic phrases, **Playbook Card** (`1930` urgent steps first), and **Show family** modal (`1930`, `cybercrime.gov.in`, `Chakshu`).
