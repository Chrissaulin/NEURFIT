#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -x .venv/bin/python ]]; then
  echo "Dependency belum terpasang. Jalankan: bash .devcontainer/setup.sh"
  exit 1
fi

for path in backend/models/tagger.keras backend/models/scorer.keras backend/demo_assets/demo_manifest.json; do
  if [[ ! -f "$path" ]]; then
    echo "File tidak ditemukan: $path"
    exit 1
  fi
done

backend_pid=""
health_file="$(mktemp)"
cleanup() {
  rm -f "$health_file"
  if [[ -n "$backend_pid" ]] && kill -0 "$backend_pid" 2>/dev/null; then
    kill "$backend_pid" 2>/dev/null || true
    wait "$backend_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "Menjalankan backend di port 8001..."
(
  cd backend
  exec ../.venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8001
) &
backend_pid=$!

for _ in {1..60}; do
  if ! kill -0 "$backend_pid" 2>/dev/null; then
    echo "Backend berhenti saat startup. Cek log di atas."
    exit 1
  fi
  if curl -fsS http://127.0.0.1:8001/api/v1/health >"$health_file" 2>/dev/null; then
    break
  fi
  sleep 2
done

if ! curl -fsS http://127.0.0.1:8001/api/v1/health >"$health_file" 2>/dev/null; then
  echo "Backend belum siap setelah 120 detik."
  exit 1
fi

cat "$health_file"
echo
if ! .venv/bin/python -c 'import json, sys; sys.exit(0 if json.load(open(sys.argv[1])).get("models_loaded") else 1)' "$health_file"; then
  echo "Model belum berhasil dimuat. Cek log backend."
  exit 1
fi

echo "Frontend: buka tab PORTS lalu set port 5173 menjadi Public."
echo "Menjalankan frontend di port 5173..."
cd frontend
VITE_API_TARGET=http://127.0.0.1:8001 npm run dev -- --host 0.0.0.0 --port 5173
