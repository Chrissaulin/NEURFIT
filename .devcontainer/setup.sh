#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PYTHON_BIN="${PYTHON_BIN:-}"
if [[ -z "$PYTHON_BIN" ]]; then
  if command -v python3.12 >/dev/null 2>&1; then
    PYTHON_BIN="python3.12"
  elif command -v python3 >/dev/null 2>&1; then
    PYTHON_BIN="python3"
  else
    echo "Python tidak ditemukan."
    exit 1
  fi
fi

if ! "$PYTHON_BIN" -c 'import sys; raise SystemExit(0 if sys.version_info[:2] == (3, 12) else 1)'; then
  echo "Butuh Python 3.12, versi saat ini: $("$PYTHON_BIN" --version 2>&1)"
  exit 1
fi

for path in backend/models/tagger.keras backend/models/scorer.keras backend/demo_assets/demo_manifest.json; do
  if [[ ! -f "$path" ]]; then
    echo "File tidak ditemukan: $path"
    exit 1
  fi
done

if ! command -v curl >/dev/null 2>&1; then
  sudo apt-get update
  sudo apt-get install -y curl
fi

if [[ ! -d .venv ]]; then
  "$PYTHON_BIN" -m venv .venv
fi

.venv/bin/python -m pip install --no-cache-dir --upgrade pip
.venv/bin/python -m pip install --no-cache-dir -r backend/requirements.txt

(
  cd frontend
  npm ci --no-audit --no-fund
)

echo
echo "Setup selesai."
echo "Jalankan: bash scripts/codespaces-start.sh"
