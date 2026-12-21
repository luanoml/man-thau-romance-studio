# Survival Studio 2D — Romance, Ancient & Modern Assets Catalog

Use these exact IDs when authoring story JSON files for `studio/cli.mjs`.

## 1. Built-in Romance, Ancient, Medieval & Modern Backgrounds (24)

| Category | Background ID | Visual Mood |
| :--- | :--- | :--- |
| **Modern Luxury & Drama** | `romance_penthouse` | High-rise luxury glass penthouse & twilight skyline |
| | `romance_office_ceo` | Executive glass office with sunlit skyline |
| | `romance_wedding_hall` | Grand gala / banquet / wedding hall with chandeliers |
| | `romance_hospital_room` | Clean modern clinic / hospital ward |
| | `romance_airport_departure` | Bright international airport departure lounge |
| | `romance_bedroom_night` | Cozy warm-lit night bedroom |
| **Modern Cozy & Outdoor** | `romance_cafe_window` | Warm sunlit window cafe |
| | `romance_rain_street` | Atmospheric rainy night city street with reflections |
| | `cyber_neon_rain` | Neon-lit rainy avenue at night |
| | `romance_seaside_sunset` | Golden sunset ocean beach |
| | `romance_cherry_blossom` | Pink cherry blossom park |
| | `autumn_ginkgo_avenue` | Golden ginkgo-lined autumn walkway |
| | `spring_flower_market` | Sunlit pastel cobblestone flower market |
| | `school_classroom_sunset` | Golden-hour nostalgic university/school classroom |
| | `vintage_library_study` | Warm oak-paneled library & sunlit study |
| | `starry_rooftop_night` | Starry night rooftop terrace overlooking city |
| | `winter_snow_bridge` | Snow-covered wooden bridge over clear winter stream |
| **Ancient / Historical (Cổ Đại)** | `ancient_palace_courtyard` | Imperial palace courtyard |
| | `ancient_peach_pavilion` | Peach blossom pavilion beside misty water |
| | `ancient_bamboo_forest` | Lush sunlit bamboo grove |
| | `ancient_lantern_street` | Festive night lantern market street |
| | `ancient_royal_chamber` | Ornate wooden royal study / chamber |
| | `moonlit_lotus_boat` | Full-moon misty lotus lake & wooden boat |
| **Medieval Fantasy (Trung Đại)** | `medieval_castle_garden` | European stone castle balcony & rose garden |

*(Plus 41 additional survival/urban backgrounds in `studio/engine/backgrounds.js`, and unlimited raster PNG/JPG paintings via `project.customBackgrounds`.)*

---

## 2. Character Styling Options (`engine/characters-romance.js`)

Always set `artStyle: "romance"` for romance/storytelling characters.

- **`hairStyle`:**
  - Female: `long_wavy`, `twin_braids`, `high_bun_ribbon`, `ancient_bun`, `bob`, `ponytail`
  - Male: `parted`, `short_spiky`, `glasses_parted` (adds slim gold eyeglasses!), `silver_long` (aristocratic long silver hair), `ancient_crown` (imperial hairpin/crown)
- **`outfitStyle`:**
  - Modern: `suit`, `dress_elegant`, `cardigan_dress`, `sweater_coat`, `school_uniform`
  - Historical / Fantasy: `hanfu_female`, `hanfu_male`, `medieval_gown`, `knight_cloak`
- **`expression`:** `calm`, `gentle_smile`, `blush`, `determined`, `worried`, `shocked`, `crying`, `heartbroken`, `angry`, `scared`
- **`prop`:** `none`, `bouquet`, `ring_box`, `umbrella`, `coffee_cup`, `tea_tray`, `lantern`, `fan`, `sword`, `scroll`, `violin`, `book`, `cat` (plump orange tabby), `camera`, `jade_flute`

---

## 3. Atmospheric Lighting & Particle FX (`engine/renderer.js`)

Set `scene.fx` to match emotional tone:
- `sunbeams` — warm diagonal golden-hour sunlight rays
- `warm_bokeh` — soft floating golden/rose cinema bokeh orbs
- `petals` — drifting cherry blossom / flower petals
- `autumn_leaves` — fluttering golden ginkgo/autumn leaves
- `snow_gentle` — soft drifting winter snowflakes
- `fireflies` — glowing warm golden fireflies at night
- `starfall` — twinkling stars and shooting stars across night sky
- `rain_heavy` — heavy dramatic rain streaks (pair with `sfx: "rain_soft"`)

---

## 4. Audio BGM Moods (`tts/audio_mix.py`)

Set `project.settings.bgmMood`:
- `"romance"` — gentle emotional piano & warm strings pad
- `"ancient"` — D-pentatonic Guzheng plucks & bamboo flute pad (Cổ Đại / Tiên Hiệp)
- `"tense"` — dark suspenseful synth & pulse (Sinh tồn / Kinh dị)
