# Manga Douga Studio v2 (`manga-studio/`) — True 2-Layer Architecture (VN + JP)

Production engine for **full-color Light-Novel / Howakyun Koi Manga style storytelling videos** for both **Vietnam (`vi`)** and **Japan (`ja`)**, engineered for **5–10s viral cut pacing** and **$0 API cost**.

## Locked Production Standard (v2)
1. **Voice Mode (`voiceMode: "single"` — Default):**
   - **Vietnamese (`vi`):** Single cohesive warm first-person storyteller **`Ngọc Linh`** (`VieNeu-TTS` offline).
   - **Japanese (`ja`):** Single cohesive natural first-person storyteller **`ja-JP-NanamiNeural`** (`Edge Neural`).
2. **Viral 5–10s Cut Pacing + Silky-Smooth 30FPS 5.7K-Supersampled Artwork (`layer1_clean_artwork.mp4`):**
   - Continuous storytelling from `00:00` (NO mid-intro title card interruption unless `--with-hook-card` is explicitly passed).
   - Smart duration-packed **5–9.5s cuts** cycling panels + 6 gentle **30fps Ken Burns motions** (`zoom_in`, `zoom_out`, `pan_right`, `pan_left`, `zoom_in_left`, `zoom_in_right`) supersampled at **`5760×3240` (3×)** before downscaling to 1080p to eliminate `zoompan` pixel-stepping jitter, with **`0.35s` crossfade transitions (`xfade`)** and 4-worker parallel rendering.
   - **GPU Acceleration:** Auto-detects **NVIDIA `h264_nvenc`** when driver supports ffmpeg NVENC SDK, with safe `libx264` multi-threaded fallback.
3. **Layer 2 — Separate Transparent Text Overlay (`subtitle` default for VN / `bubble` or `subtitle` for JP):**
   - Rendered with `omitBackground: true` completely separate from artwork.
   - **VN (`vi` — Default `textMode: "subtitle"`):** Zero speech bubbles! Clean Netflix / `人生に瞬くヒカリ`-inspired **cinema bottom subtitles** in `Be Vietnam Pro` (`text-wrap: balance`, max 1–2 lines) over a soft bottom vignette — **Ivory White** for narration, **Warm Cream-Gold (`“...”`)** for dialogue, revealing 100% of the artwork.
   - **JP (`ja`):** Supports vertical `縦書き` Mincho bubbles (`Shippori Mincho`) or clean cinema subtitles (`--text-mode subtitle`).
4. **4-Tier $0-API Image Waterfall with Strict Per-Video Style Lock (`image_router.mjs`):**
   - **Tier 1 (`flow_nb3`):** Google Flow Pro · `🍌 Nano Banana 3 (1K)` · `0 credits` · `styleGroup: flow_anime_ln` (~90/day soft cap, `x4` batch).
   - **Tier 2 (`flow_nb21`):** Google Flow Pro · `🍌 Nano Banana 2.1` (`1376×768`) · `0 credits` · `styleGroup: flow_anime_ln` (~360/day soft cap, `x4` batch, ~95% identical light-novel anime style to NB 3).
   - **Tier 3 (`flow_nb2lite`):** Google Flow Pro · `🍌 Nano Banana 2 Lite` (`1376×768`) · `0 credits` · `styleGroup: flow_manhwa_soft` (~500/day soft cap, fastest ~11s, slightly more painterly semi-realistic manhwa look).
   - **Tier 4 (`local_sdxl`):** Local NVIDIA RTX 3050 6GB (`D:\AI-Manga-Local\local_anime_gen.py` · **Animagine XL 4.0 Opt**) · `∞ unlimited`, offline · `styleGroup: local_animagine_xl4`.
   - **STRICT STYLE-LOCK RULE:** Every episode locks to **ONE single tier** with enough daily quota for the entire episode (`selectEpisodeTier(requiredPanels)`). **NEVER** mixes incompatible style groups (e.g. `flow_anime_ln` vs `flow_manhwa_soft` vs `local_animagine_xl4`) inside the same video!

## Quick Commands (v2)
```powershell
# 0. Check remaining daily quota across all 4 tiers & lock 1 tier for an episode
node image_router.mjs status
node image_router.mjs plan --panels 40 --episode EP01

# 0b. If routed to Tier 4 (Local RTX 3050), run batch generation automatically:
node image_router.mjs run-local --jobs <jobs.json>

# 1. Convert story JSON + clean CG panels into v2 5-10s single-narrator script
node convert_to_v2.mjs --project <story.json> --panels <panels.json> --out <v2_script.json>

# 2. Render full 2-layer 1080p 24fps MP4 (auto NVENC GPU + optional --save-layers <dir>)
node render_manga_v2.mjs --script <v2_script.json> --out <output.mp4>

# 3. Compose high-CTR 3-panel Manga Thumbnail (JP or VN) & exact SRT-synced SEO
node compose_manga_thumb.mjs --manifest <thumb_manifest.json>
node sync_manga_seo.mjs --manifest <seo_manifest.json>
```
