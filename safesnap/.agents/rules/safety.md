# SafeSnap Safety & Crypto Rules
- Use only consenting test photos and harmless edit prompts; never store real victim data.
- Never claim SafeSnap prevents deepfakes or blocks closed AI tools (ChatGPT, Gemini, etc.).
- Policy enforcement applies only in compliant tools such as SafeSnap's own editor.
- Use `cryptography` (Ed25519) over canonical JSON (`sort_keys=True, separators=(",", ":")`); read keys only from environment paths, never commit or log keys.
- Never store photos in the policy SQLite registry; store only signed policy metadata, pHash fingerprint, key ID, and expiry.
