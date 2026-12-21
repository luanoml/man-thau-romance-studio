#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST_DIR="${HOME}/.gemini/config/plugins/man-thau-romance-studio"

echo "============================================================"
echo "  Installing Antigravity Plugin: Man Thau Romance Studio 2D"
echo "============================================================"
mkdir -p "${DEST_DIR}"

rsync -av --delete \
  --exclude='.git' \
  --exclude='.venv' \
  --exclude='node_modules' \
  --exclude='output' \
  --exclude='projects' \
  --exclude='.ai-config.json' \
  --exclude='.env' \
  --exclude='*.mp4' \
  --exclude='*.log' \
  "${SRC_DIR}/" "${DEST_DIR}/"

echo "[OK] Installed plugin to: ${DEST_DIR}"

if [[ "${1:-}" != "--skip-engine" ]] && [[ -f "${DEST_DIR}/studio/setup.sh" ]]; then
  echo ">>> Installing Survival Studio 2D dependencies (Node.js + Python VieNeu-TTS)..."
  cd "${DEST_DIR}/studio"
  chmod +x setup.sh start.sh
  ./setup.sh
fi

echo "Done! Open Antigravity and ask it to produce your next 30-minute 2D romance episode."
