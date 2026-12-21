# Màn Thầu Radio — Production Guardrails

When producing 2D Vietnamese romance / storytelling videos for Màn Thầu Radio (or any storytelling channel using `man-thau-romance-studio`), always follow these core defaults unless the user explicitly overrides them:

1. **Voice Lock:** Default TTS engine is `vieneu` with voice **`Ngọc Linh`** (`tts: { engine: "vieneu", voice: "Ngọc Linh", refAudio: "" }`).
2. **Episode Length:** Default full-length episode target is **~30 minutes** (`7,200–7,800` Vietnamese words, 6 gripping chapters, ~36 scenes, zero filler). Adjust only when the user requests a shorter/longer runtime.
3. **Art Style:** Use **100% painted 2D/2.5D anime/manhua illustrations** (never photorealistic photos of real people). Prefer ChatGPT (`https://chatgpt.com` via browser subagent) or Nano Banana 3 in Flow when built-in image generation hits quota.
4. **Full-Bleed Creative Thumbnails (NO Template Boxes):** Never place titles inside white boxes, side panels, or repetitive cookie-cutter templates. Always compose **100% full-bleed 1280×720 posters** where Vietnamese typography floats organically over an open scenic area with soft radial contrast halos, crisp outlines, and visual QA via `read_file`.
5. **Title Convention:** Do **not** include `"Tập X"` or `"Phần X"` on thumbnails or YouTube titles for standalone single-video stories; only add part numbers when a story is explicitly multi-part.
6. **Release Packaging:** Organize every completed story into its own standalone folder `<NN-Slug>/` containing `<Slug>.mp4`, `<Slug>.srt`, `thumbnail.png`, `anh-goc.png`, and exact SRT-synced `SEO-YouTube.txt`.
7. **Content Safety & PC Power:** Keep all stories PG-13 / YouTube-safe (no explicit NSFW content). Never shut down the user's PC unless they explicitly ask for shutdown after rendering.
