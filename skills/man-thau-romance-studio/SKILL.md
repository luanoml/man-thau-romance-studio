---
name: man-thau-romance-studio
description: >-
  End-to-end automated Full-Color Manga Douga v2 production workflow for Vietnamese (Ngọc Linh VieNeu-TTS)
  and Japanese (ja-JP-NanamiNeural Sukatto/Romance) YouTube storytelling videos: 5-10s viral cut pacing,
  silky 30fps 4K-supersampled Ken Burns, +30% large cinema bottom subtitles (no bubbles, no mid-intro card),
  fused single-pass RTX GPU h264_nvenc rendering, 4-tier $0-API style-locked image router (Google Flow NB3 ->
  NB2.1 -> NB2 Lite -> Local SDXL Animagine XL 4.0), 3-panel Manga Thumbnails, and SRT-synced YouTube SEO.
---

# Màn Thầu Manga & Romance Studio v2 — Automated Production Runbook (VN + JP)

This skill powers the complete **Manga Douga Studio v2 (`manga-studio/`)** pipeline for producing viral full-color Light-Novel / Anime storytelling videos for both **Vietnam (`vi`)** and **Japan (`ja`)** at **$0 API cost**.

---

## 0. First-Time Setup on a New Machine / Antigravity Account

1. Locate the installed plugin directory (`~/.gemini/config/plugins/man-thau-romance-studio/`).
2. Install shared Node (`playwright-core`) + Python (`vieneu`, `edge-tts`, `soundfile`, `numpy`) dependencies inside `studio/`:
   - **Windows:** run `studio\SETUP-WINDOWS.bat` (or `.\install-windows.ps1`).
   - **macOS / Linux:** run `chmod +x studio/setup.sh && ./studio/setup.sh`.
3. **Optional NVIDIA GPU Acceleration (`h264_nvenc`):**
   - `render_manga_v2.mjs` auto-detects `h264_nvenc`. If the host NVIDIA driver supports NVENC API 12.2 while system `ffmpeg` requires 13.0, place `ffmpeg 7.0.2` at `D:\AI-Manga-Local\ffmpeg-nvenc\ffmpeg.exe` (or set `MANGA_FFMPEG`) to unlock instant hardware encoding without updating drivers.
4. **Optional Tier-4 Local Anime Generator (6GB+ NVIDIA VRAM):**
   - Create a Python 3.12 venv on a spacious drive (`D:\AI-Manga-Local\.venv`), install `torch` CUDA 12.4 + `diffusers` + `transformers` + `accelerate` + `safetensors` + `pillow` + `optimum-quanto`, and download `cagliostrolab/animagine-xl-4.0` (`animagine-xl-4.0-opt.safetensors`, ~6.5 GB) into `D:\AI-Manga-Local\models\`.
   - `local_anime_gen.py` quantizes UNet to `int8` (~2.69 GB peak VRAM) so even an RTX 3050 6GB generates unlimited 16:9 anime CGs offline with zero watermarks.

---

## 1. Story Architecture & Viral Duration Math

- **Voice Mode (LOCKED):** Single cohesive warm first-person storyteller (`voiceMode: "single"`):
  - **Vietnamese (`vi`):** `Ngọc Linh` (`VieNeu-TTS` offline, ~4.1 words/sec).
  - **Japanese (`ja`):** `ja-JP-NanamiNeural` (`Edge Neural`, ~5.5 chars/sec).
- **Recommended Viral Manga Douga Runtime:**
  - **15–20 minutes (Sweet Spot — matches top 50K–915K view channels):**
    - VN: `3,800–4,600` words (6 chapters × 5 scenes = 30 scenes → ~150–175 cuts at ~6s/cut).
    - JP: `5,000–6,200` chars (6 chapters × 5 scenes = 30 scenes → ~150–175 cuts at ~6s/cut).
  - **~30 minutes (Long-Form):**
    - VN: `7,200–7,800` words · JP: `9,200–10,400` chars.
- Write vivid, zero-filler stories with sharp emotional dialogue (`"..."` in VN / `「...」` in JP) alternating naturally with inner narration so the 2-color cinema subtitles feel alive. Keep all stories PG-13 / YouTube-safe.

---

## 2. 4-Tier $0-API Image Waterfall & Strict Per-Video Style Lock (`image_router.mjs`)

Before generating images for ANY episode needing `N` panels (e.g., 24–36 unique 16:9 panels), lock ONE tier:

```powershell
node manga-studio/image_router.mjs status
node manga-studio/image_router.mjs plan --panels 30 --episode EP01
```

| Tier | ID | Source & Specs | Cost | Style Group | Daily Buffer |
| :--- | :--- | :--- | :---: | :--- | :---: |
| **1** | `flow_nb3` | Google Flow Pro · `Nano Banana 3 (1K)` (`1344×756`) | `0 credits` | `flow_anime_ln` | ~90 / day |
| **2** | `flow_nb21` | Google Flow Pro · `Nano Banana 2.1` (`1376×768`) | `0 credits` | `flow_anime_ln` (~95% identical to NB 3) | ~360 / day |
| **3** | `flow_nb2lite` | Google Flow Pro · `Nano Banana 2 Lite` (`1376×768`) | `0 credits` | `flow_manhwa_soft` (softer painterly manhwa) | ~500 / day |
| **4** | `local_sdxl` | Local RTX GPU · `Animagine XL 4.0 Opt` (`1024×576`) | `0đ · ∞` | `local_animagine_xl4` (crisp modern anime) | Unlimited |

### Style-Lock, Expressive Acting & High-Contrast Art Direction Rules
- **NEVER mix different `styleGroup`s in the same video** (do not mix Flow Anime with NB 2 Lite or Local SDXL inside one episode).
- Only `flow_nb3` ↔ `flow_nb21` share `flow_anime_ln` for emergency mid-episode continuation.
- **High-Impact Viral Anime Expressions & Pop Contrast (MANDATORY — NO Flat/Mild Faces):**
  - Model visual drama after top 500K–900K view channels (`ほわきゅん恋まんが`, `人生に瞬くヒカリ`): use **tight 65–80% frame-height close-ups** on emotional beats, **rich vibrant contrast & deeper shadows** (avoid pale, washed-out, hazy flat lighting!), and **vivid unmistakable facial acting**:
    - *Shock / Karma Panic:* wide dilated trembling eyes, shrunken pupils, pale blue-grey dread shadow across brow, cold sweat drops, gasping mouth, recoiling posture.
    - *Anger / Betrayal:* sharp deeply furrowed brows, fierce glaring eyes, clenched teeth, dramatic dynamic action (ripping papers, slammed desk, pointing finger).
    - *Smug Villainess:* sly narrowed eyes, arrogant raised chin, wicked side-smirk.
    - *Heartbreak / Moved:* glistening overflowing tears rolling down warm flushed cheeks, trembling lips, bright emotional eye catchlights.
    - *Triumph / Healing Romance:* radiant confident eyes, luminous golden rim lighting, deep atmospheric bokeh separating characters sharply from the background.
- Lock exact Character Visual DNA (hair color/cut, eye color, outfit) verbatim across every panel prompt, always ending with: `16:9 widescreen composition, rich vivid anime cel shading with crisp contrast and luminous rim lighting, completely clean artwork with NO text, NO speech bubbles, NO letters, NO numbers, NO UI.`
- After generating on Flow, record usage (`node manga-studio/image_router.mjs mark-used --tier flow_nb3 --count 30`) or mark exhausted (`mark-exhausted --tier flow_nb3`).
- For Tier 4 Local runs: `node manga-studio/image_router.mjs run-local --jobs <jobs.json>`.

---

## 3. Silky 30FPS GPU Rendering & +30% Cinema Subtitles (`convert_to_v2.mjs` + `render_manga_v2.mjs`)

1. Convert story + panels JSON into a v2 script (**5–9s cuts**, **no mid-intro hook card**, **clean cinema bottom subtitles**):
   ```powershell
   node manga-studio/convert_to_v2.mjs --project <story.json> --panels <panels.json> --out <v2_script.json> --text-mode subtitle --target-cut-sec 7.5
   ```
   *(Pass `--text-mode bubble` ONLY if the user explicitly requests vertical Japanese manga bubbles; pass `--with-hook-card` ONLY if the user explicitly requests a split-screen intro card.)*
2. Render 1080p 30fps MP4 + synced `.srt` + `.timeline.json` via fused single-pass **GPU `hevc_nvenc` (H.265 `hvc1`, `-cq 27 -maxrate 2.8M` → ~350–500 MB per 35-min episode!)** with 4K→1080p silky 30fps Ken Burns + `+30%` large cinema subtitles (`49–52px` VN `Be Vietnam Pro` / `50–54px` JP `Noto Sans JP`, White narration & Warm Cream-Gold dialogue):
   ```powershell
   node manga-studio/render_manga_v2.mjs --script <v2_script.json> --out <release-folder>/<Slug>.mp4
   ```
   *(Pass `--codec h264` if H.264 output is ever explicitly requested.)*
3. Visually inspect 3–4 extracted frames from the rendered MP4 via `read_file` to verify crisp typography, zero watermarks, and clean artwork.

---

## 4. High-CTR Full-Bleed Twist Poster Thumbnails (VN + JP) & Exact SRT-Synced SEO

1. **Default Thumbnail Style for BOTH Vietnamese (`vi`) and Japanese (`ja`) — Full-Bleed Twist Creative Poster (`compose_fullbleed_thumbs.mjs`):**
   - Pick **1 high-impact dramatic twist scene straight from the episode's panels** with **strong vivid character expressions** cleanly framed on one side and an open scenic half on the other — NO 3-panel boxes or rectangular templates.
   - Float crisp multi-font typography cleanly in the **eye-level center/upper-middle open half (`cy ≈ 325–355`, leaving the bottom-right corner 100% clear for YouTube's duration badge)** over a soft radial contrast halo:
     - **VN (`lang: "vi"`):** `Dancing Script` + `Playfair Display` + `Lora` + `✦ Màn Thầu Radio ✦` (themes: `autumn_warm`, `emerald_gold`, `ceo_sunset`, `sapphire_star`, `ancient_aqua`, `sunny_sticker`).
     - **JP (`lang: "ja"`):** `Shippori Mincho` + `Noto Serif JP` + `✦ スカッと恋まんが ✦` (themes: `jp_sukatto_gold`, `jp_sakura_roudoku`).
     ```powershell
     node manga-studio/compose_fullbleed_thumbs.mjs --manifest <fullbleed_thumb.json>
     ```
   - Omit `"Tập X"` / `"第X話"` on standalone episodes. *(Optional 3-panel `compose_manga_thumb.mjs` remains available if explicitly requested.)*
   - **Mandatory visual QA via `read_file`** on every `thumbnail.png` to ensure zero text overlap on faces and zero black edges.
2. Compute exact chapter start timestamps from `<Slug>.timeline.json` into `<Slug>.chapters.json`, then run:
   ```powershell
   node manga-studio/sync_manga_seo.mjs --manifest <seo_manifest.json>
   ```
   - **YouTube Title Limit (MANDATORY):** Always keep `ytTitle` **under 100 characters (`<= 100`, ideally `70–95` chars)** and omit `"Tập X"` / `"第X話"` on standalone episodes. (`sync_manga_seo.mjs` validates and enforces `<= 100` chars automatically.)
3. Verify release folder `<NN-Slug>/` contains `<Slug>.mp4`, `<Slug>.srt`, `thumbnail.png`, `anh-goc.png`, `SEO-YouTube.txt`, and `panels/`.
4. **Delivery & Google Drive Sync (LOCKED):**
   - **Japanese (`lang: "ja"`):** Upload `<Slug>.mp4`, `<Slug>.srt`, `thumbnail.png`, `anh-goc.png`, and `SEO-YouTube.txt` into a matching subfolder under Google Drive **`ANTIGRANVITY - SEI`** (`15dbbv4Qc7MuZUyqUiwW6Y_mK7lsAQ5Si`) via `gdrive mutate mkdir` & `gdrive mutate upload`.
   - **Vietnamese (`lang: "vi"`):** Keep locally ONLY on drive `E:` (`manga-studio/output/Kenh-Manga-VN/<NN-Slug>/`); do **not** upload Vietnamese videos to Google Drive.
