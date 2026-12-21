FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
ENV HOST=0.0.0.0
ENV PORT=4177
ENV CHROME_PATH=/usr/bin/chromium
ENV PYTHON_BIN=/app/.venv/bin/python
ENV HF_HOME=/data/hf-cache

# System packages: Chromium, FFmpeg, Vietnamese-capable fonts, Python 3.12 via uv
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    ffmpeg \
    chromium \
    fonts-noto \
    fonts-dejavu-core \
    libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

# Install uv for fast deterministic Python 3.12 venv
RUN curl -LsSf https://astral.sh/uv/install.sh | sh
ENV PATH="/root/.local/bin:${PATH}"

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY requirements.txt ./
RUN uv venv --python 3.12 /app/.venv \
    && uv pip install --python /app/.venv/bin/python -r requirements.txt

COPY . .

RUN mkdir -p /app/projects /app/output /data/hf-cache

EXPOSE 4177

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:4177/api/health || exit 1

CMD ["node", "server.mjs"]
