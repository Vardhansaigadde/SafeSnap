# Member C - Frontend and content lead
**Owns:** `apps/web/`, `packages/evidence/`, `scamshield/`, demo and pitch.

## Day 1
- [ ] React + Vite app in `apps/web/`. Pages: Upload, Report.
- [ ] Before/after slider component.
- [ ] Report page rendering MOCK JSON that follows docs/API_CONTRACT.md (hashes, invisibility, test table, grade badge).

## Day 2
- [ ] Connect Upload to `POST /api/protect` and poll `GET /api/jobs/{id}`.
- [ ] Browser camera capture page (`getUserMedia`).
- [ ] Always show the limits text from docs/CLAIMS.md on the Report page.

## Phase 3
- [ ] Source Finder page: upload suspicious image, show match, confidence, difference map.
- [ ] `packages/evidence/`: ReportLab PDF with hashes, timestamp, steps taken, and 1930 / cybercrime.gov.in guidance. `POST /api/evidence`.

## Phase 4 - Scam Shield (start with 3 playbooks)
- [ ] `scamshield/playbooks/*.yaml`: job scam, image blackmail, digital arrest first. Each has signals and "do this now" steps. Then KYC and UPI/QR if time.
- [ ] Message/screenshot analyser (rules first, OCR later), family card, Chakshu/1930 routing.

## Demo (you lead)
- [ ] Write docs/DEMO_SCRIPT.md, rehearse, record a backup video.
- [ ] Test set help: take consenting photos for A.

## Done means
A user can upload, see the before/after slider and the honest Report, open Source Finder, and download the evidence PDF.
