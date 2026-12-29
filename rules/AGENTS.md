# Màn Thầu Manga & Romance Studio v2 — Production Guardrails (VN + JP)

When producing storytelling videos using `man-thau-romance-studio`, follow these locked **Manga Douga v2** defaults unless the user explicitly overrides them:

1. **Primary Format (Manga Douga v2 — NO 2D vector puppets):**
   - Use **`manga-studio/`** (`convert_to_v2.mjs` + `render_manga_v2.mjs` + `image_router.mjs` + `compose_manga_thumb.mjs` + `sync_manga_seo.mjs`) for all new Vietnamese and Japanese episodes.
   - Open directly into the story at `00:00` and flow continuously — **do NOT insert a Split-Screen Hook Title Card mid-video** unless explicitly requested (`--with-hook-card`).
2. **Voice Mode (LOCKED — Single Cohesive First-Person Storyteller):**
   - Always use **`voiceMode: "single"`** (never multi-AI dialogue voice switching):
     - **Vietnamese (`lang: "vi"`):** **`Ngọc Linh`** (`VieNeu-TTS` offline).
     - **Japanese (`lang: "ja"`):** **`ja-JP-NanamiNeural`** (`Edge Neural`).
3. **Subtitles & Clean Full-Bleed Artwork (`textMode: "subtitle"` — NO Speech Bubbles by Default):**
   - Reveal **100% of the clean full-bleed Light-Novel Anime CG artwork** — **do NOT use speech bubbles** unless explicitly requested (`--text-mode bubble`).
   - Use **+30% Large Cinema Bottom Subtitles** (`Be Vietnam Pro` for VN at `49–52px`; `Noto Sans JP` for JP at `50–54px`, `text-wrap: balance`, 1–2 lines max over a soft bottom vignette): **Ivory White** for narration and **Warm Cream-Gold** (`“...”` / `「...」`) for spoken dialogue.
4. **Silky-Smooth 30FPS Motion, Compact H.265 (`hevc_nvenc`) & Viral 5–10s Cut Cadence:**
   - Target **5–9s visual cuts** (`~6–8s` average) with **`0.35s` crossfades**, **4K-supersampled (`3840×2160` → `1080p`) 30fps Ken Burns** (eliminates pixel-stepping jitter), fused single-pass compositing, and automatic **NVIDIA GPU `hevc_nvenc` (H.265 `hvc1`, `-cq 27 -maxrate 2.8M`)** for compact YouTube-ready files (~350–500 MB per 35-min episode, 4× smaller than H.264 high-bitrate, with safe `h264_nvenc`/`libx264` fallback).
5. **4-Tier $0-API Image Waterfall, Exhaust-Flow-First Approval Gate & Strict Per-Video Style Lock (`image_router.mjs`):**
   - Always exhaust ALL 3 Google Flow `0-credit` tiers first (locking ONE styleGroup per video via `node image_router.mjs plan --panels <N> --episode <ID>`):
     1. **Tier 1 (`flow_nb3`):** Google Flow Pro `Nano Banana 3 (1K)` · `0 credits` · `styleGroup: flow_anime_ln` (~90/day)
     2. **Tier 2 (`flow_nb21`):** Google Flow Pro `Nano Banana 2.1` (`1376×768`) · `0 credits` · `styleGroup: flow_anime_ln` (~360/day, ~95% matching NB 3)
     3. **Tier 3 (`flow_nb2lite`):** Google Flow Pro `Nano Banana 2 Lite` (`1376×768`) · `0 credits` · `styleGroup: flow_manhwa_soft` (~500/day, slightly softer painterly manhwa style)
     4. **Tier 4 (`local_sdxl` — REQUIRES EXPLICIT USER APPROVAL):** Local NVIDIA GPU (`Animagine XL 4.0 Opt` int8 quantized, `D:\AI-Manga-Local\local_anime_gen.py`) · `∞ unlimited` · `styleGroup: local_animagine_xl4`. **ONLY notify and ask the user before switching to Local GPU image generation AFTER all 3 Google Flow tiers are completely exhausted — NEVER auto-switch silently to Local GPU.**
   - **STRICT RULE:** NEVER mix incompatible style groups (e.g. Flow Anime vs NB 2 Lite vs Local SDXL) inside the same video.
   - **Expressive High-Impact Acting & Vivid Contrast (NO Flat/Washed-Out Art):** Every scene prompt MUST direct vivid, unmistakable anime facial acting inspired by top 500K–900K view channels (`ほわきゅん恋まんが`, `人生に瞬くヒカリ`): tight 65–80% close-ups for emotional peaks, bold readable expressions (wide trembling eyes & pale forehead dread shadow for shock/panic, sharp glaring brows & clenched teeth for fury, sly wicked smirk for villains, glistening overflowing tears for heartbreak, radiant sparkling eyes & warm blush for triumph/romance), rich cel+airbrush contrast, vivid eyes, and strong figure-ground separation so characters POP off the background (never pale, washed-out, or mild/blank expressions).
6. **Thumbnails, Titles & Release Packaging:**
   - **Both Vietnamese (`lang: "vi"`) & Japanese (`lang: "ja"`) — Full-Bleed Twist Creative Poster Thumbnail (`compose_fullbleed_thumbs.mjs`):** Use **1 single full-bleed 16:9 high-impact twist scene straight from the video** (main characters with strong dramatic expressions on one side, open scenic half on the other — NO 3-panel boxes or rectangular frames). Place the floating multi-font typography cleanly in the **eye-level center/upper-middle open half (`cy ≈ 325–355`, NEVER pushed down into the bottom-right corner where YouTube's duration badge sits)** over a soft radial contrast halo (`Dancing Script` + `Playfair Display` + `Lora` + `✦ Màn Thầu Radio ✦` for VN; `Shippori Mincho` + `Noto Serif JP` + `✦ スカッと恋まんが ✦` for JP, varied themes per video, mandatory visual QA via `read_file`). *(Only use 3-panel `compose_manga_thumb.mjs` if explicitly requested.)*
   - Do **not** include `"Tập X"` / `"Phần X"` / `"第X話"` on thumbnails or YouTube titles for standalone episodes.
   - **YouTube Title Length (HARD LIMIT):** Every YouTube video title MUST be **strictly under 100 characters (`<= 100`, target `70–95` chars)** so YouTube never rejects or truncates it. (`sync_manga_seo.mjs` enforces `<= 100` chars automatically.)
   - Package every episode in `<NN-Slug>/` with `<Slug>.mp4`, `<Slug>.srt`, `thumbnail.png`, `anh-goc.png`, `SEO-YouTube.txt`, and `panels/`.
   - **Storage & Google Drive Distribution Rule (LOCKED):**
     - **Japanese (`lang: "ja"`):** Always upload completed release deliverables (`<Slug>.mp4`, `<Slug>.srt`, `thumbnail.png`, `anh-goc.png`, `SEO-YouTube.txt`) into Google Drive folder **`ANTIGRANVITY - SEI`** (`https://drive.google.com/drive/folders/15dbbv4Qc7MuZUyqUiwW6Y_mK7lsAQ5Si`).
     - **Vietnamese (`lang: "vi"`):** Save locally ONLY on drive `E:` (`manga-studio/output/Kenh-Manga-VN/<NN-Slug>/`) — **do NOT upload Vietnamese episodes to Google Drive** unless explicitly requested.
7. **Content Safety & PC Power:** Keep all stories PG-13 / YouTube-safe. Never shut down the user's PC unless explicitly requested.
