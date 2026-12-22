# Màn Thầu Romance Studio 2D — Production Guardrails (VN + JP)

When producing 2D/2.5D storytelling videos using `man-thau-romance-studio`, follow these core defaults unless the user explicitly overrides them:

1. **Voice & Market Mode:**
   - **Vietnamese Mode (Default — Màn Thầu Radio):** `tts: { engine: "vieneu", voice: "Ngọc Linh", refAudio: "" }`.
   - **Japanese Mode (`ja-JP` — スカッと / 朗読):** Switch automatically when the user asks for Japanese stories/channels: `tts: { engine: "edge", voice: "ja-JP-NanamiNeural", refAudio: "" }` (or `ja-JP-KeitaNeural` / `en-US-AvaMultilingualNeural::ja`).
2. **Episode Length (~30 Minutes Standard):**
   - **Vietnamese:** `7,200–7,800` words (6 chapters × ~6 scenes = ~36 scenes, ~4.1 words/sec).
   - **Japanese:** `9,200–10,400` characters (6 chapters × ~6 scenes = ~36 scenes, ~5.5 Japanese chars/sec).
   - Zero repetitive filler; adjust length only when the user requests a different runtime.
3. **Art Style & Opening Retention Rule:** Use **100% painted 2D/2.5D anime/manhua illustrations** (never photorealistic photos of real people). Prefer ChatGPT (`https://chatgpt.com` via browser subagent) or Nano Banana 3 in Flow when built-in image generation hits quota. **Never use the static cover/thumbnail painting on `scenes[0]`** — always open immediately at `00:00` with lively animated 2D characters, expressions, props, and atmospheric FX for strong opening retention; embed the clean cover painting **ONLY on the final closing scene (`scenes[last]`)** as a cinematic end-card.
4. **Full-Bleed Creative Thumbnails (NO Template Boxes):** Never place titles inside white boxes, side panels, or repetitive cookie-cutter templates. Always compose **100% full-bleed 1280×720 posters** where Vietnamese (`Playfair Display`, `Dancing Script`, `Lora`, `Baloo 2`) or Japanese (`Shippori Mincho`, `Noto Serif JP`, `Zen Maru Gothic`, `Klee One`) typography floats organically over an open scenic area with soft radial contrast halos, crisp outlines, and mandatory visual QA via `read_file`.
5. **Title Convention:** Do **not** include `"Tập X"` / `"Phần X"` (or `"第X話"`) on thumbnails or YouTube titles for standalone single-video stories; only add part numbers when a story is explicitly multi-part.
6. **Release Packaging:** Organize every completed story into its own standalone folder `<NN-Slug>/` containing `<Slug>.mp4`, `<Slug>.srt`, `thumbnail.png`, `anh-goc.png`, and exact SRT-synced `SEO-YouTube.txt`.
7. **Content Safety & PC Power:** Keep all stories PG-13 / YouTube-safe (no explicit NSFW content). Never shut down the user's PC unless they explicitly ask for shutdown after rendering.
