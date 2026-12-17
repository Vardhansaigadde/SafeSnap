#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
export USE_MOCK_WORKER="${USE_MOCK_WORKER:-true}"
uvicorn apps.api.main:app --host 127.0.0.1 --port "${PORT:-8765}" --reload
