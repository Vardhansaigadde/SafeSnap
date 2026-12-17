#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if git ls-files | grep -E '(^|/)\.env$|\.(pt|pth|ckpt|safetensors|pem|key)$' >/dev/null 2>&1; then
  echo "ERROR: Forbidden tracked file (.env, weights, or private key) found in git index."
  git ls-files | grep -E '(^|/)\.env$|\.(pt|pth|ckpt|safetensors|pem|key)$'
  exit 1
fi

if git grep -nE '(MODAL_TOKEN_SECRET|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN (RSA|OPENSSH|EC|PRIVATE) KEY)' -- ':!.env.example' ':!scripts/check_secrets.sh' >/dev/null 2>&1; then
  echo "ERROR: Potential secret detected in tracked files."
  exit 1
fi

echo "Secret scan passed."
