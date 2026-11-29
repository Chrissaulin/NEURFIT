# NEURFIT — Smart Wardrobe

Aplikasi web klasifikasi pakaian otomatis & rekomendasi *outfit* mix-and-match.
Spesifikasi lengkap ada di [`prd.md`](prd.md).

## Struktur

- `ml/` — pipeline machine learning: **EDA**, **preprocessing**, dan starter modeling
  (notebook). Mulai dari [`ml/README.md`](ml/README.md).
- `backend/` — FastAPI + SQLite (rencana).
- `frontend/` — React + Vite + TypeScript (rencana).

## ML cepat

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r ml\requirements.txt
# letakkan dataset di ml/data/ (lihat ml/README.md), lalu jalankan notebook:
#   ml/eda.ipynb -> ml/preprocessing.ipynb -> ml/modeling.ipynb
```

Dataset dan artefak ML besar tidak di-commit (lihat `.gitignore`). Artefak model
aplikasi (~20 MB) dan demo assets tetap di-commit agar demo GitHub Codespaces
langsung berjalan.

## Demo via GitHub Codespaces

1. Buka repo di GitHub, pilih **Code → Codespaces → Create codespace on main**.
2. Pilih mesin **2-core** dan tunggu `postCreateCommand` selesai.
3. Jalankan:

   ```bash
   bash scripts/codespaces-start.sh
   ```

4. Buka tab **PORTS**, ubah port `5173` menjadi **Public**, lalu buka URL
   `https://<codespace-name>-5173.app.github.dev`.
5. Port `8001` cukup private karena frontend mem-proxy `/api` dan `/uploads`.

Jika setup otomatis gagal, jalankan manual:

```bash
bash .devcontainer/setup.sh
bash scripts/codespaces-start.sh
```

Catatan: Codespaces gratis memiliki kuota bulanan, DB/uploads bersifat
sementara, dan URL berubah jika Codespace dibuat ulang.
