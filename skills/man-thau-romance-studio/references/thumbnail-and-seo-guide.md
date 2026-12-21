# Full-Bleed Creative Thumbnails & YouTube SEO Guide

## 1. Thumbnail Design Principles (Màn Thầu Radio Standard)

1. **100% Full-Bleed Painted Artwork (`1280×720`):**
   - Never put text inside white boxes, torn paper cards, or split-screen rectangular panels.
   - Draw the clean 16:9 ChatGPT/Flow illustration edge-to-edge (`cover` scaling).
2. **Organic Contrast Without Boxes:**
   - Use a soft, subtle `radialGradient` halo (`rgba(..., 0.65–0.78)` fading smoothly to `0`) strictly behind the typography block so letters remain effortless to read on mobile thumbnails without obscuring the scenery.
3. **Font Loading & Vietnamese Diacritics:**
   - Always preload Google Fonts (`Playfair Display`, `Dancing Script`, `Lora`, `Baloo 2`, `Mali`) with Vietnamese accented sample text via `await document.fonts.load(...)` and `await document.fonts.ready` before drawing.
4. **Zero Overlap & Shadow Hygiene:**
   - Always auto-fit every line with `fitText(text, family, weight, startSize, maxW)` to prevent clipping or colliding with the heroine's face/props.
   - Reset `ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;` immediately after drawing shadowed strokes/shapes.
5. **Style Rotation Across Episodes:**
   - Rotate palette & typography mood to match genre:
     - **Modern CEO Glow-Up:** Burgundy-dark outline + ivory & molten sunset gold (`Playfair Display` + `Dancing Script`).
     - **Medical / Healing Botanical:** Deep forest-emerald outline + crisp white & elixir gold (`Playfair Display` + `Lora`).
     - **Midnight Tech / Luxury Gala:** Deep sapphire outline + diamond ice-silver & star gold (`Playfair Display` + `Dancing Script`).
     - **Ancient / Historical:** Deep indigo-teal glow + pearl-aqua & warm moon-gold calligraphy.
     - **Cozy Youth / Flower Shop:** Warm cocoa/berry sticker-halo rounded lettering (`Baloo 2` + `Mali`), slight playful `-3°` tilt.
6. **Mandatory QA:**
   - Visually inspect every generated `thumbnail.png` with `read_file` before starting video renders.

---

## 2. YouTube SEO Standards (`SEO-YouTube.txt`)

- **Title:** Compelling, emotional Vietnamese hook + `| Màn Thầu Radio` (under 100 chars preferred; **never** add `"Tập X"` for standalone stories).
- **Description:**
  - 2-paragraph emotional hook with relevant emojis.
  - Voice & duration line (`Ngọc Linh (VieNeu-TTS)` + exact synced `MM:SS`).
  - Exact **6-chapter timestamps** parsed directly from the rendered `.srt` file (`00:00 CHƯƠNG 1...`).
  - Channel CTA (`Màn Thầu Radio (@manthauradio)`) + 5–7 focused hashtags.
- **Tags:** Comma-separated high-intent Vietnamese keywords strictly trimmed to **`<= 500` characters** (YouTube's hard limit).
