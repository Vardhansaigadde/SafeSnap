# SafeSnap Folder Ownership Rules
- Member A: `workers/gpu/`, `packages/photo/evaluation/`, `packages/scam/engine/`, `packages/scam/eval/`, `docs/COMMERCIAL_TESTS.md`, `docs/LICENCES.md`
- Member B: `apps/api/`, `packages/photo/provenance/`, `packages/photo/sourcefinder/`, `packages/scam/ocr/`, `packages/scam/stt/`, `scripts/`, `docs/PRIVACY.md`, `pyproject.toml`
- Member C: `apps/web/`, `packages/photo/evidence/`, `packages/scam/playbooks/`, `packages/scam/family_card/`, `docs/CLAIMS.md`, `docs/DEMO_SCRIPT.md`
- Shared API contracts (`docs/API_PHOTO.md`, `docs/API_SCAM.md`, `docs/API_CONTRACT.md`) require all three members to agree before breaking changes; keep new fields optional.
