---
name: man-thau-romance-studio
description: >-
  End-to-end automated production workflow for 2D/2.5D Vietnamese romance and storytelling YouTube videos
  (~30 min episodes, 1080p MP4, VieNeu-TTS Ngọc Linh voice, ChatGPT 16:9 illustrations, full-bleed creative
  thumbnails, and SRT-synced YouTube SEO). Use when the user asks to write, illustrate, design thumbnails for,
  or batch-render 2D romance/ancient/modern/karma-reversal/healing storytelling videos, upgrade 2D studio
  assets, or install/set up the Survival Studio 2D engine on a new machine.
---

# Màn Thầu Romance Studio 2D — Automated Video Production Runbook

This skill packages the complete, battle-tested pipeline for producing high-retention 2D/2.5D Vietnamese storytelling videos (Màn Thầu Radio style) at 1080p with **VieNeu-TTS (`Ngọc Linh`)**, **65+ built-in 2D backgrounds**, **expressive characters/props/lighting FX**, **ChatGPT 16:9 paintings** embedded as full-bleed Ken Burns opening/closing scenes, **full-bleed no-template creative thumbnails**, and **exact SRT-synced YouTube SEO**.

---

## 0. First-Time Setup on a New Machine / Account

If `studio/` (the bundled Survival Studio 2D engine) does not yet have `node_modules/` or `.venv/`:

1. Locate the plugin directory containing this skill (either `~/.gemini/config/plugins/man-thau-romance-studio/` or the cloned repo directory).
2. Run the platform installer inside `studio/`:
   - **Windows:** run `SETUP-WINDOWS.bat` (installs `playwright-core`, Python `.venv` with `vieneu`, `soundfile`, `numpy`, and `ffmpeg` check).
   - **macOS / Linux:** run `chmod +x setup.sh && ./setup.sh`.
3. Verify Edge/Chromium is available for Playwright rendering (`playwright-core` uses `channel: "msedge"` on Windows or installed Chromium on Linux/macOS).
4. Set your working output directory (default: `<studio>/output/Kenh-Ngon-Tinh-2D/`).

---

## 1. Story Architecture & Word Count Math (~30 Minutes Standard)

Measured VieNeu-TTS **`Ngọc Linh`** speaking speed is **~4.10 Vietnamese words/second** (~246 words/minute):

| Target Video Duration | Target Word Count | Chapters × Scenes | Avg Words / Scene |
| :--- | :--- | :--- | :--- |
| **~30 minutes (Default)** | **7,200 – 7,800 words** | **6 chapters × 6 scenes (36 scenes)** | ~200–215 words |
| ~15 minutes | 3,500 – 3,800 words | 4 chapters × 5 scenes (20 scenes) | ~180–190 words |
| ~10 minutes | 2,400 – 2,600 words | 2–3 chapters × 6 scenes (14–16 scenes) | ~160–180 words |

### Script Crafting Checklist
- Write gripping, zero-filler Vietnamese storytelling with sharp dialogue, emotional stakes, vivid confrontations, and satisfying payoff ("hả hê lật kèo", cổ đại xuyên không, trung đại kỳ ảo, trọng sinh, hiện đại chữa lành).
- Keep every story PG-13 / YouTube-safe.
- Use **3–6 distinct characters per story** (varying `hairStyle`, `outfitStyle`, `prop`, and palette) and rotate through the 24+ romance/ancient/modern backgrounds & lighting FX (`fireflies`, `autumn_leaves`, `snow_gentle`, `sunbeams`, `starfall`, `petals`, `warm_bokeh`, `rain_heavy`) — see [Assets Catalog](./references/assets-catalog.md).
- Set `bgmMood`:
  - `"ancient"` for Cổ Đại / Xuyên Không / Tiên Hiệp (generates D-pentatonic Guzheng + flute pad).
  - `"romance"` for Hiện Đại / Chữa Lành / Trọng Sinh / Trung Đại Châu Âu.
  - `"tense"` for Sinh tồn / Kinh dị / Trinh thám.
- Build story JSON files cleanly with [lib_story_builder.mjs](./scripts/lib_story_builder.mjs) (never pass complex Vietnamese strings inline via `node -e` on Windows PowerShell 5.1, which strips quotes; always write a `.mjs` file and run `node script.mjs`).

---

## 2. Generating 16:9 Cinema Paintings (ChatGPT / Nano Banana 3)

While writing the story JSONs, run image generation in parallel:

1. Invoke the `browser` subagent on `https://chatgpt.com` (or Google Flow / Nano Banana 3 if ChatGPT hits quota).
2. Request **16:9 widescreen landscape 2.5D anime/manhua digital paintings** in separate fresh chats:
   - **Composition rule:** Place the heroine/subject on the **LEFT half (`x = 15%–52%`)** facing slightly right, leaving the **RIGHT half** open atmospheric scenery so thumbnail typography floats cleanly without blocking faces or props.
   - **Strict negatives:** `zero text, no letters, no titles, no logos, no watermark, pure anime/manhua painting (no real-life photos)`.
3. Verify `BROWSER_HOST_FACTS` confirms visited origins and visually inspect every downloaded PNG with `read_file`.
4. Copy each clean painting to `<release-folder>/anh-goc.png` AND embed it into the story JSON under `customBackgrounds` **ONLY for `scenes[last]`** (closing Ken Burns end-card, `actors: []`). **Keep `scenes[0]` 100% animated** with expressive 2D characters, poses, props, and dynamic background/FX right from `00:00` so the opening hook stays lively and engaging!

---

## 3. Full-Bleed No-Template-Box Creative Thumbnails

Follow [Thumbnail & SEO Guide](./references/thumbnail-and-seo-guide.md) and adapt [compose_fullbleed_thumbs.mjs](./scripts/compose_fullbleed_thumbs.mjs):

- **NEVER use white template boxes, split cards, or repetitive rectangular frames.**
- Draw the 16:9 painting **100% full-bleed** onto a `1280×720` HTML5 Canvas in Playwright Chromium/Edge.
- Explicitly `await document.fonts.load(...)` with Vietnamese diacritic sample text (`Playfair Display`, `Dancing Script`, `Lora`, `Baloo 2`, `Mali`) before drawing any text.
- Place typography organically over the open scenic half with a **soft radial atmospheric glow halo** behind text only, crisp dark outline, gradient fill, and sparkle accents. Always reset `ctx.shadowColor = "transparent"` and `ctx.shadowBlur = 0` after shadowed strokes.
- Auto-fit every line with a `fitText(text, family, weight, startSize, maxW)` helper so text never overflows canvas edges or overlaps character faces/props.
- Brand subtly with **`Màn Thầu Radio`** (or the user's channel name) and **omit `"Tập X"`** for standalone single-video stories.
- **Mandatory Visual QA:** Inspect every generated `thumbnail.png` with `read_file` and fix any overlap or margin issue before rendering videos.

---

## 4. Batch 1080p MP4 Rendering & Exact SRT-Synced YouTube SEO

1. Generate initial `SEO-YouTube.txt` files using [sync_youtube_seo.mjs](./scripts/sync_youtube_seo.mjs) (Title without `"Tập"`, compelling hook description, 6-chapter timestamps, hashtags, and `<= 500` character tags).
2. Render each project via `survival-studio/cli.mjs`:
   ```powershell
   node cli.mjs projects/<story>.json --out "<release-folder>\<Slug>.mp4" --thumb "$env:TEMP\tmp_thumb.png" --fps 15
   ```
   - **Important:** Pass `--thumb` to `$env:TEMP\...` so the CLI does **not** overwrite your custom ChatGPT `thumbnail.png`.
   - **Windows PowerShell 5.1 tip:** Use `[Win32.Power]::SetThreadExecutionState([uint32]2147483649)` (decimal `uint32`, never signed hex `0x80000001`) to prevent sleep during long renders.
   - **Never spawn long renders with `Start-Process`** inside a short command (Windows Job Objects kill child processes on shell exit). Always run [render_batch.ps1](./scripts/render_batch.ps1) directly as a background `run_command` with an appropriate `NotificationTimeoutSeconds` (~25 min per 30-min video on CPU `libx264` at 15 FPS).
3. Immediately after rendering finishes, re-run [sync_youtube_seo.mjs](./scripts/sync_youtube_seo.mjs) so every chapter timestamp in `SEO-YouTube.txt` matches the exact second-level timing of the rendered `.srt` file.
4. Verify every release folder contains all 5 deliverables:
   - `<Slug>.mp4` (1080p H.264 + -14 LUFS mastered audio)
   - `<Slug>.srt` (synced Vietnamese or Japanese subtitles)
   - `thumbnail.png` (visually QA'd 1280×720 full-bleed poster)
   - `anh-goc.png` (clean 16:9 master artwork)
   - `SEO-YouTube.txt` (ready-to-paste Title, Description with exact chapters, and Tags)

---

## 5. Japanese Market Mode (`ja-JP` · スカッと / 朗読 / 寝落ち)

This studio natively supports producing high-RPM **Japanese YouTube storytelling channels** (e.g. **スカッと系 / ざまぁ** karma-reversal dramas, **修羅場** family/workplace twists, and **朗読・寝落ち** cozy bedtime stories) with zero extra setup!

### Built-in Free Japanese Neural Voices (`studio/tts/vieneu_tts.py`)
Set `lang: "ja"` in `buildStoryProject(...)` or configure `project.tts` directly:
- `engine: "edge"`, `voice: "ja-JP-NanamiNeural"` — Natural female Japanese narrator (best all-around for スカッと & romance).
- `engine: "edge"`, `voice: "ja-JP-KeitaNeural"` — Natural male Japanese narrator.
- `engine: "edge"`, `voice: "en-US-AvaMultilingualNeural::ja"` — Soft warm female voice (ideal for bedtime healing / 朗読・寝落ち).
- `engine: "edge"`, `voice: "en-US-AndrewMultilingualNeural::ja"` — Deep warm male voice.

### Japanese Duration Math (~30 Minutes Standard)
Natural Japanese narration runs at **~5.5 characters/second** (~330 characters/minute, excluding spaces):

| Target Video Duration | Target Character Count (JA) | Chapters × Scenes | Avg Chars / Scene |
| :--- | :--- | :--- | :--- |
| **~30 minutes (Default)** | **9,500 – 10,200 chars** | **6 chapters × 6 scenes (36 scenes)** | ~265–285 chars |
| ~15 minutes | 4,800 – 5,200 chars | 4 chapters × 5 scenes (20 scenes) | ~240–260 chars |

### Japanese Localization, Thumbnails & SEO Checklist
1. **Cultural Localization:** Use natural Japanese names (e.g. 桜井 美咲, 黒澤 蓮, 高橋 誠), Japanese currency (`万円` / `億円`), realistic Japanese settings (Tokyo penthouse, Kyoto autumn avenue, cherry blossom park, modern hospital, snowy bridge), and natural spoken Japanese narration (`です・ます` or literary `だ・である` consistent throughout).
2. **Japanese Full-Bleed Thumbnails:** Pass `"lang": "ja"` and `"theme": "jp_sukatto_gold"` or `"jp_sakura_roudoku"` in your manifest to `compose_fullbleed_thumbs.mjs`. The script automatically preloads Japanese Google Fonts (`Shippori Mincho`, `Noto Serif JP`, `Zen Maru Gothic`, `Klee One`) so Kanji/Kana never fall back to harsh system fonts!
3. **Japanese YouTube SEO:** Pass `"lang": "ja"` in your manifest to `sync_youtube_seo.mjs`. Use high-CTR Japanese YouTube bracket hooks (`【スカッと】`, `【朗読】`, `【修羅場】`, `【逆転劇】`, `【ざまぁ】`) and targeted Japanese tags (`スカッと, スカッとする話, 朗読, 寝落ち, 作業用BGM, 感動, 逆転劇, 2Dアニメ`) strictly under 500 chars.

