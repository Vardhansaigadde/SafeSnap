# Member C - Frontend and content lead
**Owns:** `apps/web/`, `packages/photo/evidence/`, `packages/scam/playbooks/`, `packages/scam/family_card/`, `docs/CLAIMS.md`, `docs/DEMO_SCRIPT.md`.

## App Shell & Shared
- [x] `apps/web/.env.example` (`VITE_API_URL`) and `src/shared/` (`apiClient`, `apiTypes`, `i18n`, `StateNotice` for loading/error/empty/timeout + job polling).
- [x] `src/app/AppShell.jsx` & `router.js`: two-tab shell (`Photo` / `Scam`), shared header, `EN / HI / TE` language toggle, honest-limits footer, and strict isolation between modules.

## Photo Screens (`src/photo/`) & Evidence (`packages/photo/evidence/`)
- [x] `Upload`, `Camera`, `BeforeAfterSlider`, `GradeBadge`, `Report` (with grade & honest-limits footer), `SourceFinder`, and `Evidence` / PDF download button.
- [x] `packages/photo/evidence/`: ReportLab PDF with hashes, timestamp, steps taken, and `1930` / `cybercrime.gov.in` guidance.

## Scam Screens (`src/scam/`) & Content (`packages/scam/`)
- [x] `Check` (paste, screenshot OCR upload, recording upload, `"Have I already paid or shared an OTP?"` toggle) and `Result` (`PressureMeter` with highlights, `PlaybookCard`, `"Show family"` `FamilyCard`).
- [x] `packages/scam/playbooks/*.yaml` (`digital_arrest`, `job`, `blackmail`, `kyc`, `upi_qr`) and `packages/scam/family_card/`.

## Demo (you lead)
- [x] Update `docs/DEMO_SCRIPT.md` for the 2-tab (`Photo` / `Scam`) flow.
- [ ] Rehearse and record the backup demo video.
- [ ] Take ~10 consenting photos for Member A (`data/photo/testset/`, never commit).
