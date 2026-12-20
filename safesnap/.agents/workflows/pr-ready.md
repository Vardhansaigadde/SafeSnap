---
description: Run tests, secret scan, verify changed files and folder ownership, and check docs before PR
---
# PR-Ready Checklist (`/pr-ready`)

1. **Run automated tests & contract check**
   - Python tests: `.venv\Scripts\python.exe -m pytest tests packages/photo/evaluation/tests packages/photo/evidence/tests packages/scam/engine/tests packages/scam/eval/tests packages/scam/playbooks/tests -v`
   - OpenAPI contract check: `.venv\Scripts\python.exe scripts/contract_check.py`
   - Frontend tests & build (in `apps/web/`): `npm test && npm run build`
2. **Run secret & forbidden-file scan**
   - Run `bash scripts/check_secrets.sh` (or `git ls-files` + `git grep` for `.env`, `.pem`, `.key`, `.db`, `.pt`, `.safetensors`, API tokens).
   - Confirm no Ed25519 private keys or SQLite policy registry files are tracked.
3. **Review changed files & folder ownership**
   - Run `git status -s` and `git diff --stat`.
   - Confirm changes stay within owned folders and new API fields are optional/backward-compatible.
4. **Cross-review & docs check**
   - Confirm Ed25519 signing signs canonical JSON (`sort_keys=True, separators=(",", ":")`) and tamper tests genuinely fail on 1-byte modification or wrong key.
   - Confirm `/api/photo/verify` never returns `valid` for a stripped file without a valid manifest.
   - Confirm `docs/API_PHOTO.md`, `docs/PRIVACY.md`, `docs/CLAIMS.md`, `docs/LICENCES.md`, and `docs/DEMO_SCRIPT.md` match the implementation.
