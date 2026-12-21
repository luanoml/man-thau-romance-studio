#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "======================================================"
echo "  CAI DAT SURVIVAL STUDIO 2D (LINUX / MACOS / VPS)"
echo "======================================================"

command -v node >/dev/null 2>&1 || { echo "[LOI] Chua cai Node.js (>= 20)."; exit 1; }
command -v ffmpeg >/dev/null 2>&1 || { echo "[LOI] Chua cai ffmpeg (vd: sudo apt install ffmpeg)."; exit 1; }

echo "[1/3] Cai dat goi Node.js..."
npm install

echo "[2/3] Cai dat Python 3.12 .venv + VieNeu-TTS..."
export PATH="$HOME/.local/bin:$PATH"
if ! command -v uv >/dev/null 2>&1; then
  echo "Chua co uv - dang tu dong cai uv..."
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi

uv venv --python 3.12 --clear .venv
uv pip install --python .venv/bin/python -r requirements.txt

echo "[3/3] Tao file .env mac dinh (neu chua co)..."
[ -f .env ] || cp .env.example .env

echo ""
echo "======================================================"
echo "  CAI DAT THANH CONG! Chay: ./start.sh"
echo "======================================================"
