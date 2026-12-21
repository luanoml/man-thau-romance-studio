/**
 * survival-studio · engine/ai-director.mjs
 * Multi-Provider AI Storyboard Director (BYOK):
 * - free   : Default $0 local keyword & pacing director supporting all 41 backgrounds (VI / EN / JA)
 * - gemini : Google Gemini API (user-provided API key)
 * - openai : OpenAI / ChatGPT API or any OpenAI-compatible Base URL (OpenRouter, DeepSeek, Groq, Ollama)
 * - claude : Anthropic Claude API (user-provided API key)
 */

import { BACKGROUND_LIST } from "./backgrounds.js";
import { sanitizeSvg } from "./custom-assets.js";

const VALID_BG_IDS = new Set(BACKGROUND_LIST.map((b) => b.id));
const VALID_POSES = new Set(["idle", "walk", "sneak", "run", "shush", "crouch", "point", "fallen"]);
const VALID_FX = new Set(["", "fire_alarm", "glass_shatter", "darkness", "door_pound"]);
const VALID_EXPRESSIONS = new Set(["calm", "worried", "scared", "determined", "shocked", "angry"]);
const VALID_PROPS = new Set(["none", "flashlight", "crowbar", "medkit", "water_bottle", "radio"]);
const VALID_SFX = new Set(["", "alarm", "footsteps", "heartbeat", "zombie_groan", "radio_static", "door_creak", "day_boom", "engine_rumble", "whoosh"]);
const VALID_HAIR = new Set(["spiky", "side_part", "messy", "ponytail", "bob", "elder_cap"]);
const VALID_OUTFITS = new Set(["tactical_hoodie", "hoodie", "jacket", "shirt", "labcoat", "apron", "skirt_top"]);
const VALID_ACCESSORIES = new Set(["none", "backpack", "glasses", "scarf", "cap", "headband"]);

function cleanHex(val, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(val || "").trim()) ? String(val).trim() : fallback;
}

function slugifyId(text, fallback = "npc") {
  const s = String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return s && s !== "hero" ? s : `${fallback}_${Math.floor(Math.random() * 900 + 100)}`;
}

function sanitizeCastSpec(raw, idHint) {
  const id = slugifyId(raw?.id || raw?.name || idHint, "npc");
  const gender = raw?.gender === "female" ? "female" : "male";
  return {
    id,
    name: String(raw?.name || id).slice(0, 32),
    role: String(raw?.role || "người sống sót").slice(0, 48),
    badgeColor: cleanHex(raw?.badgeColor, gender === "female" ? "#be185d" : "#1d4ed8"),
    skinColor: cleanHex(raw?.skinColor, "#f3cdb0"),
    hairStyle: VALID_HAIR.has(raw?.hairStyle) ? raw.hairStyle : gender === "female" ? "ponytail" : "side_part",
    hairColor: cleanHex(raw?.hairColor, "#18181b"),
    outfitStyle: VALID_OUTFITS.has(raw?.outfitStyle) ? raw.outfitStyle : gender === "female" ? "jacket" : "shirt",
    topColor: cleanHex(raw?.topColor, gender === "female" ? "#ec4899" : "#2563eb"),
    accentColor: cleanHex(raw?.accentColor, "#facc15"),
    bottomColor: cleanHex(raw?.bottomColor, "#334155"),
    shoeColor: cleanHex(raw?.shoeColor, "#1e293b"),
    accessory: VALID_ACCESSORIES.has(raw?.accessory) ? raw.accessory : "none",
    prop: VALID_PROPS.has(raw?.prop) ? raw.prop : "none",
    gender,
  };
}

/**
 * $0 Local Free Supporting Character Extractor (Vietnamese / English / Japanese)
 * Detects named characters & survival archetypes mentioned in the script and builds distinct 2D rigs.
 */
export function freeExtractCastFromScript(rawText, baseProject = {}) {
  const text = String(rawText || "");
  const lower = text.toLowerCase();
  const heroName = String(baseProject?.channel?.mascot?.name || "Minh").toLowerCase();
  const cast = {};

  const palette = [
    { badge: "#be185d", top: "#db2777", accent: "#fbcfe8" },
    { badge: "#b45309", top: "#d97706", accent: "#fef08a" },
    { badge: "#1d4ed8", top: "#2563eb", accent: "#93c5fd" },
    { badge: "#6d28d9", top: "#7c3aed", accent: "#ddd6fe" },
    { badge: "#15803d", top: "#16a34a", accent: "#bbf7d0" },
    { badge: "#b91c1c", top: "#dc2626", accent: "#fecaca" },
  ];

  // 1. Detect Vietnamese honorific + proper name patterns (e.g. "Chú Danh", "Bác sĩ Lan", "Cô Mai", "Anh Long", "Bé Bi")
  const namedRegex = /\b(Chú|Ông|Bác sĩ|Bác|Anh|Chị|Cô|Bà|Bé|Em)\s+([A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ][a-zàáâãèéêìíòóôõùúăđĩũơưạảấầẩẪậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]{1,14})\b/g;
  const seenNames = new Set([heroName]);
  let match;
  let idx = 0;

  while ((match = namedRegex.exec(text)) !== null) {
    const title = match[1];
    const proper = match[2];
    const fullName = `${title} ${proper}`;
    const keyName = proper.toLowerCase();
    if (seenNames.has(keyName) || ["nhưng", "khi", "đang", "cũng", "vẫn", "đã", "không", "rất"].includes(keyName)) continue;
    seenNames.add(keyName);

    const isFemale = ["Chị", "Cô", "Bà"].includes(title) || ["lan", "mai", "linh", "thảo", "hoa", "nhi", "trang", "vy", "hương", "ngọc", "yến"].includes(keyName);
    const isElder = ["Chú", "Ông", "Bác", "Bà"].includes(title);
    const pal = palette[idx % palette.length];
    idx++;

    let outfitStyle = isFemale ? "jacket" : "shirt";
    let role = "người sống sót";
    let accessory = "none";
    let prop = "none";
    let hairStyle = isFemale ? "ponytail" : isElder ? "elder_cap" : "side_part";

    if (title === "Bác sĩ") {
      outfitStyle = "labcoat";
      role = "bác sĩ · hỗ trợ y tế";
      accessory = "glasses";
      prop = "medkit";
    } else if (title === "Bé" || title === "Em") {
      outfitStyle = "hoodie";
      role = "người sống sót nhỏ tuổi";
      hairStyle = isFemale ? "bob" : "messy";
    } else if (isElder) {
      role = "người sống sót lớn tuổi";
      accessory = isFemale ? "scarf" : "cap";
      prop = isFemale ? "water_bottle" : "crowbar";
    } else {
      outfitStyle = isFemale ? "skirt_top" : "hoodie";
      accessory = idx % 2 === 0 ? "backpack" : "glasses";
      prop = idx % 2 === 0 ? "flashlight" : "water_bottle";
    }

    const spec = sanitizeCastSpec({
      id: slugifyId(fullName, "npc"),
      name: fullName,
      role,
      badgeColor: pal.badge,
      skinColor: isElder ? "#e7ba97" : "#f5d0b5",
      hairStyle,
      hairColor: isElder ? "#94a3b8" : "#18181b",
      outfitStyle,
      topColor: outfitStyle === "labcoat" ? "#e2e8f0" : pal.top,
      accentColor: pal.accent,
      bottomColor: outfitStyle === "skirt_top" ? "#f8fafc" : "#334155",
      accessory,
      prop,
      gender: isFemale ? "female" : "male",
    });
    cast[spec.id] = spec;
    if (Object.keys(cast).length >= 6) break;
  }

  // 2. Archetype role detection if script mentions specific roles without proper names
  const archetypes = [
    {
      kw: ["đầu bếp", "nhà bếp", "chef", "cook", "料理人"],
      spec: { id: "chef_npc", name: "Chú Đầu Bếp", role: "đầu bếp · giữ kho thực phẩm", badgeColor: "#b45309", skinColor: "#e7ba97", hairStyle: "elder_cap", hairColor: "#94a3b8", outfitStyle: "apron", topColor: "#2563eb", accentColor: "#f8fafc", bottomColor: "#1e293b", accessory: "cap", prop: "crowbar", gender: "male" },
    },
    {
      kw: ["bác sĩ", "y tá", "doctor", "nurse", "医者", "看護師"],
      spec: { id: "medic_npc", name: "Bác sĩ Lan", role: "y tế · cứu thương", badgeColor: "#be185d", skinColor: "#f6d5bc", hairStyle: "ponytail", hairColor: "#18181b", outfitStyle: "labcoat", topColor: "#e2e8f0", accentColor: "#38bdf8", bottomColor: "#334155", accessory: "glasses", prop: "medkit", gender: "female" },
    },
    {
      kw: ["bảo vệ", "cảnh sát", "quân nhân", "lính", "guard", "police", "soldier", "警備員", "警察"],
      spec: { id: "security_npc", name: "Chú Bảo Vệ", role: "an ninh · trực gác đêm", badgeColor: "#1d4ed8", skinColor: "#e7ba97", hairStyle: "elder_cap", hairColor: "#64748b", outfitStyle: "shirt", topColor: "#1e40af", accentColor: "#fbbf24", bottomColor: "#1e293b", accessory: "cap", prop: "crowbar", gender: "male" },
    },
    {
      kw: ["nhân viên siêu thị", "chủ siêu thị", "thu ngân", "cashier", "store clerk", "店員"],
      spec: { id: "clerk_npc", name: "Nhân viên Siêu Thị", role: "nhân viên ca tối", badgeColor: "#15803d", skinColor: "#f5d0b5", hairStyle: "bob", hairColor: "#18181b", outfitStyle: "apron", topColor: "#16a34a", accentColor: "#fef08a", bottomColor: "#1e293b", accessory: "none", prop: "flashlight", gender: "female" },
    },
    {
      kw: ["cô gái", "nữ sinh", "sinh viên", "rich girl", "student", "女子", "学生"],
      spec: { id: "girl_npc", name: "Mai Anh", role: "người sống sót đi cùng", badgeColor: "#db2777", skinColor: "#f8d8c0", hairStyle: "ponytail", hairColor: "#111827", outfitStyle: "skirt_top", topColor: "#f472b6", accentColor: "#ffffff", bottomColor: "#f8fafc", accessory: "headband", prop: "water_bottle", gender: "female" },
    },
    {
      kw: ["tài xế", "lái xe", "driver", "運転手"],
      spec: { id: "driver_npc", name: "Anh Tài Xế", role: "tài xế xe cứu hộ", badgeColor: "#9a3412", skinColor: "#e7ba97", hairStyle: "messy", hairColor: "#1f2937", outfitStyle: "jacket", topColor: "#78350f", accentColor: "#f59e0b", bottomColor: "#334155", accessory: "scarf", prop: "radio", gender: "male" },
    },
    {
      kw: ["sáu người khác", "nhóm người", "người đàn ông", "survivors", "group", "仲間"],
      spec: { id: "survivor_ally", name: "Hùng", role: "đồng đội sống sót", badgeColor: "#6d28d9", skinColor: "#f0c8a8", hairStyle: "spiky", hairColor: "#18181b", outfitStyle: "hoodie", topColor: "#7c3aed", accentColor: "#e9d5ff", bottomColor: "#334155", accessory: "backpack", prop: "crowbar", gender: "male" },
    },
  ];

  for (const arch of archetypes) {
    if (Object.keys(cast).length >= 6) break;
    if (arch.kw.some((k) => lower.includes(k))) {
      const s = sanitizeCastSpec(arch.spec);
      if (!cast[s.id]) cast[s.id] = s;
    }
  }

  // Always guarantee at least 2 distinct supporting survivors if script has multiple people or user clicked AI Generate Cast
  if (Object.keys(cast).length === 0) {
    const fallback1 = sanitizeCastSpec({ id: "ally_1", name: "Hùng", role: "người sống sót đi cùng", badgeColor: "#1d4ed8", hairStyle: "side_part", outfitStyle: "jacket", topColor: "#2563eb", accentColor: "#fbbf24", accessory: "backpack", prop: "crowbar", gender: "male" });
    const fallback2 = sanitizeCastSpec({ id: "ally_2", name: "Linh", role: "y tá · người sống sót", badgeColor: "#be185d", hairStyle: "ponytail", outfitStyle: "labcoat", topColor: "#e2e8f0", accentColor: "#38bdf8", accessory: "glasses", prop: "medkit", gender: "female" });
    cast[fallback1.id] = fallback1;
    cast[fallback2.id] = fallback2;
  }

  return cast;
}

function buildCastPrompt(rawText, heroName) {
  return `You are a 2D cartoon character designer for a survival animation channel.
Read the story script below and extract ALL supporting characters (EXCLUDE the main protagonist "${heroName}").
For each supporting character (up to 6 key characters), design a distinct, memorable flat-2D cartoon appearance matching their role in the story.

ALLOWED hairStyle: "spiky", "side_part", "messy", "ponytail", "bob", "elder_cap"
ALLOWED outfitStyle: "tactical_hoodie", "hoodie", "jacket", "shirt", "labcoat", "apron", "skirt_top"
ALLOWED accessory: "none", "backpack", "glasses", "scarf", "cap", "headband"
ALLOWED prop: "none", "flashlight", "crowbar", "medkit", "water_bottle", "radio"
ALLOWED gender: "male", "female"

Return ONLY valid raw JSON (no markdown fences):
{
  "cast": [
    {
      "id": "snake_case_id",
      "name": "Character display name in script language",
      "role": "Short role subtitle in script language",
      "badgeColor": "#hex6",
      "skinColor": "#f3cdb0",
      "hairStyle": "ponytail",
      "hairColor": "#18181b",
      "outfitStyle": "labcoat",
      "topColor": "#e2e8f0",
      "accentColor": "#38bdf8",
      "bottomColor": "#334155",
      "shoeColor": "#1e293b",
      "accessory": "glasses",
      "prop": "medkit",
      "gender": "female"
    }
  ]
}

SCRIPT:
${rawText}`;
}

export async function generateCastFromScript(rawText, baseProject = {}, cfg = DEFAULT_AI_CONFIG) {
  const provider = cfg?.provider || "free";
  const hasKey = Boolean((cfg?.apiKey || "").trim());
  const heroName = baseProject?.channel?.mascot?.name || "Minh";

  if (provider === "free" || (!hasKey && provider !== "openai")) {
    const cast = freeExtractCastFromScript(rawText, baseProject);
    return { mode: "free", cast, addedCount: Object.keys(cast).length };
  }

  try {
    const prompt = buildCastPrompt(rawText, heroName);
    const raw = await callProviderRaw(prompt, cfg);
    const parsed = parseJsonRobust(raw);
    const list = Array.isArray(parsed?.cast) ? parsed.cast : parsed?.cast && typeof parsed.cast === "object" ? Object.values(parsed.cast) : [];
    const cast = {};
    for (const item of list.slice(0, 8)) {
      const spec = sanitizeCastSpec(item);
      cast[spec.id] = spec;
    }
    if (!Object.keys(cast).length) {
      const fb = freeExtractCastFromScript(rawText, baseProject);
      return { mode: `${provider}-fallback`, cast: fb, addedCount: Object.keys(fb).length };
    }
    return {
      mode: provider,
      model: cfg.model || PROVIDER_DEFAULTS[provider]?.model,
      cast,
      addedCount: Object.keys(cast).length,
    };
  } catch (err) {
    const fb = freeExtractCastFromScript(rawText, baseProject);
    return {
      mode: "free-fallback",
      warning: `API ${provider} lỗi (${err.message}) → đã tự tạo nhân vật phụ bằng chế độ miễn phí.`,
      cast: fb,
      addedCount: Object.keys(fb).length,
    };
  }
}

export const DEFAULT_AI_CONFIG = {
  provider: "free", // free | gemini | openai | claude
  apiKey: "",
  model: "",
  baseUrl: "",
};

export const PROVIDER_DEFAULTS = {
  free: { model: "local-free-director", baseUrl: "" },
  gemini: { model: "gemini-2.5-flash", baseUrl: "https://generativelanguage.googleapis.com/v1beta" },
  groq: { model: "llama-3.1-8b-instant", baseUrl: "https://api.groq.com/openai/v1" },
  grok: { model: "grok-3-mini", baseUrl: "https://api.x.ai/v1" },
  openai: { model: "gpt-4o-mini", baseUrl: "https://api.openai.com/v1" },
  claude: { model: "claude-sonnet-4-20250514", baseUrl: "https://api.anthropic.com/v1" },
};

/**
 * Smart Cinema Beat Grouper:
 * Merges short choppy 1-sentence lines (e.g. "Chúng tôi bị mắc kẹt.", "Tôi ngã xuống.")
 * into smooth 6-13s story beats while ALWAYS starting a fresh scene on Day/Night transitions.
 */
function groupScriptIntoBeats(rawText, maxChars = 225) {
  const rawLines = String(rawText || "")
    .split(/\n\s*\n+|\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (rawLines.length <= 10) return rawLines;

  const isDayStart = (s) => /^(ngày\s+|đến\s+ngày|đêm\s+|day\s+\d|night\s+\d|\d+日目|最初の夜)/i.test(s);
  const isTitleLine = (s, i) => i === 0 && s.length < 70 && s === s.toUpperCase() && !/[.!?]$/.test(s);

  const beats = [];
  let buf = "";
  rawLines.forEach((line, idx) => {
    if (isTitleLine(line, idx)) return;
    if (!buf) {
      buf = line;
      return;
    }
    const forceBreak =
      isDayStart(line) ||
      buf.length >= maxChars ||
      buf.length + line.length + 1 > maxChars + 35 ||
      (buf.length > 95 && /(radio|trực thăng|kính vỡ|rút dao|túm lấy|mỉm cười|chọn a hay b)/i.test(line));
    if (forceBreak) {
      beats.push(buf);
      buf = line;
    } else {
      buf = `${buf} ${line}`;
    }
  });
  if (buf) beats.push(buf);
  return beats;
}

/**
 * Upgraded $0 local free storyboard director covering all 41 backgrounds (Vietnamese, English & Japanese keywords)
 * with smart beat grouping, scene FX, fallen pose, uniformed zombies, and anti-repetition logic.
 */
export function freeConvertScriptToScenes(rawText, baseProject = {}) {
  const paragraphs = groupScriptIntoBeats(rawText);

  const keywordRules = [
    { bg: "supermarket_entrance", kw: ["cửa kính siêu thị", "qua kính siêu thị", "cửa siêu thị", "supermarket entrance", "スーパーの入口", "ガラス越し"] },
    { bg: "supermarket_storage", kw: ["kho hàng", "kho siêu thị", "thùng carton", "storage room", "warehouse", "倉庫"] },
    { bg: "supermarket_aisle", kw: ["siêu thị", "kệ hàng", "đồ hộp", "thùng mì", "supermarket", "aisle", "スーパー"] },
    { bg: "convenience_store", kw: ["tiện lợi", "convenience store", "7-eleven", "コンビニ"] },
    { bg: "mall_atrium", kw: ["trung tâm thương mại", "thang cuốn", "shopping mall", "ショッピングモール"] },
    { bg: "underground_parking", kw: ["hầm gửi xe", "bãi đỗ xe", "tầng hầm", "parking", "garage", "地下駐車場"] },
    { bg: "stairwell_cutaway", kw: ["cầu thang", "thang máy", "stairwell", "stairs", "elevator", "階段", "エレベーター"] },
    { bg: "glass_skybridge", kw: ["hành lang kính", "cầu nối", "sân trường đông", "skybridge", "渡り廊下"] },
    { bg: "school_classroom", kw: ["lớp học", "bảng xanh", "bàn ghế", "classroom", "教室"] },
    { bg: "school_courtyard", kw: ["sân trường", "trường đại học", "campus", "courtyard", "校庭", "大学"] },
    { bg: "dorm_room", kw: ["ký túc xá", "giường tầng", "dorm", "寮"] },
    { bg: "library_night", kw: ["thư viện", "kệ sách", "đèn bàn", "library", "図書館"] },
    { bg: "office_floor", kw: ["văn phòng", "công ty", "máy tính", "office", "オフィス"] },
    { bg: "server_room", kw: ["máy phát điện", "trạm điện", "máy chủ", "cúp điện", "generator", "power", "電源", "発電機"] },
    { bg: "subway_train_inside", kw: ["toa tàu", "trong tàu", "train car", "電車の中"] },
    { bg: "subway_station", kw: ["tàu điện ngầm", "ga tàu", "đường ray", "subway", "metro", "地下鉄", "駅"] },
    { bg: "airport_terminal", kw: ["sân bay", "chuyến bay", "tân sơn nhất", "airport", "terminal", "空港"] },
    { bg: "gas_station_night", kw: ["cây xăng", "trạm xăng", "nhiên liệu", "gas station", "fuel", "ガソリンスタンド"] },
    { bg: "highway_bridge", kw: ["cầu vượt", "cao tốc", "kẹt cứng xe", "highway", "bridge", "高速道路", "橋"] },
    { bg: "apartment_balcony", kw: ["ban công", "nhìn xuống", "balcony", "ベランダ"] },
    { bg: "apartment_hallway", kw: ["hành lang chung cư", "tầng 21", "chung cư", "apartment hall", "マンションの廊下"] },
    { bg: "apartment_living", kw: ["căn hộ", "phòng khách", "kéo rèm", "living room", "apartment", "アパート", "部屋"] },
    { bg: "rooftop_night", kw: ["sân thượng", "mái nhà", "trực thăng", "rooftop", "helicopter", "屋上", "ヘリ"] },
    { bg: "street_market", kw: ["chợ", "bún riêu", "xe đẩy", "market", "市場"] },
    { bg: "pharmacy_room", kw: ["kho thuốc", "nhà thuốc", "thuốc men", "băng gạc", "pharmacy", "medicine", "薬局", "薬"] },
    { bg: "hospital_ward", kw: ["phòng bệnh", "giường bệnh", "nhịp tim", "hospital ward", "病室"] },
    { bg: "hospital_corridor", kw: ["bệnh viện", "cấp cứu", "hành lang bệnh viện", "hospital", "病院"] },
    { bg: "quarantine_checkpoint", kw: ["quân đội", "cách ly", "phong tỏa", "chốt chặn", "quarantine", "military", "checkpoint", "隔離", "軍"] },
    { bg: "underground_bunker", kw: ["hầm trú ẩn", "cửa thép", "bunker", "shelter", "シェルター", "地下室"] },
    { bg: "police_station", kw: ["cảnh sát", "camera", "cctv", "an ninh", "police", "security", "警察", "監視カメラ"] },
    { bg: "dark_kitchen", kw: ["nhà bếp", "bếp", "đầu bếp", "cái muỗng", "kitchen", "chef", "キッチン"] },
    { bg: "radio_closeup", kw: ["radio", "tần số", "sóng", "phát thanh", "87.5", "frequency", "broadcast", "ラジオ", "周波数"] },
    { bg: "infographic_dark", kw: ["chai nước", "ngụm", "chia lương", "lương khô", "khẩu phần", "ration", "water bottle", "水", "食料"] },
    { bg: "forest_night", kw: ["rừng", "đồi thông", "sương mù", "forest", "woods", "森"] },
    { bg: "riverbank_dusk", kw: ["ven sông", "bờ sông", "hoàng hôn", "river", "川"] },
    { bg: "snowstorm_street", kw: ["bão tuyết", "tuyết", "lạnh cóng", "snowstorm", "blizzard", "吹雪", "雪"] },
    { bg: "flooded_street", kw: ["lũ lụt", "ngập nước", "mưa bão", "flood", "洪水", "大雨"] },
    { bg: "safe_zone_gate", kw: ["khu an toàn", "cổng cứu hộ", "điểm trú ẩn", "safe zone", "安全地帯"] },
    { bg: "city_street_night", kw: ["đường phố", "thành phố", "chạy loạn", "xe cộ", "street", "city", "街", "道路"] },
    { bg: "reading_room", kw: ["im lặng", "chốt cửa", "khóa cửa", "phòng kín", "phòng đọc", "silent", "quiet", "barricade", "静かに", "鍵"] },
  ];

  const fallbackCycle = [
    "city_street_night",
    "supermarket_entrance",
    "supermarket_aisle",
    "supermarket_storage",
    "stairwell_cutaway",
    "reading_room",
    "glass_skybridge",
    "underground_parking",
    "rooftop_night",
    "dark_kitchen",
    "radio_closeup",
  ];

  const sfxMap = {
    hospital_corridor: "alarm",
    supermarket_entrance: "alarm",
    stairwell_cutaway: "footsteps",
    reading_room: "heartbeat",
    underground_bunker: "door_creak",
    glass_skybridge: "zombie_groan",
    city_street_night: "alarm",
    supermarket_aisle: "footsteps",
    supermarket_storage: "door_creak",
    radio_closeup: "radio_static",
    road_escape: "engine_rumble",
    quarantine_checkpoint: "alarm",
    rooftop_night: "whoosh",
    infographic_dark: "day_boom",
  };

  let prevBg = "";
  return paragraphs.map((p, idx) => {
    const isLast = idx === paragraphs.length - 1 && paragraphs.length >= 3;
    const lower = p.toLowerCase();

    let bg = null;
    for (const rule of keywordRules) {
      if (rule.kw.some((k) => lower.includes(k))) {
        bg = rule.bg;
        break;
      }
    }
    if (!bg) {
      bg = fallbackCycle[idx % fallbackCycle.length];
    }
    // Strong anti-repetition: never repeat identical background back-to-back across a long story
    const relatedAngles = {
      supermarket_aisle: ["supermarket_entrance", "supermarket_storage", "convenience_store", "reading_room", "dark_kitchen", "police_station", "underground_parking"],
      supermarket_entrance: ["supermarket_aisle", "city_street_night", "supermarket_storage", "mall_atrium"],
      hospital_corridor: ["hospital_ward", "pharmacy_room", "stairwell_cutaway", "reading_room", "glass_skybridge"],
      city_street_night: ["highway_bridge", "gas_station_night", "subway_station", "street_market", "quarantine_checkpoint"],
      apartment_hallway: ["apartment_living", "apartment_balcony", "stairwell_cutaway", "rooftop_night"],
      school_courtyard: ["school_classroom", "library_night", "glass_skybridge", "dorm_room", "stairwell_cutaway"],
    };
    if (bg === prevBg) {
      const alts = relatedAngles[bg] || fallbackCycle;
      bg = alts[idx % alts.length];
      if (bg === prevBg) bg = alts[(idx + 1) % alts.length];
    }

    if (isLast && (lower.includes("chọn") || lower.includes("a hay b") || lower.includes("bình luận") || lower.includes("option a") || lower.includes("comment") || lower.includes("コメント"))) {
      bg = "road_escape";
    }
    prevBg = bg;

    const dayMatch = p.match(/(ngày\s+(?:thứ\s+)?\d+|ngày\s+(?:đầu\s+tiên|thứ\s+\S+)|đêm\s+đầu\s+tiên|day\s+\d+|night\s+\d+|\d+日目|最初の夜)/i);
    const wordCount = p.split(/\s+/).length;
    const charEst = p.length / 13.5;
    const estDur = Math.max(4.5, Math.min(18, Math.round(Math.max(wordCount / 2.8, charEst) * 10) / 10 + 1.0));

    const noActorsBg = bg === "radio_closeup" || bg === "road_escape" || bg === "infographic_dark";
    const actorY = bg === "stairwell_cutaway" ? 765 : bg === "glass_skybridge" ? 582 : 825;
    const actorToY = bg === "stairwell_cutaway" ? 695 : actorY;

    const scene = {
      id: `scene-${idx + 1}`,
      label: `Cảnh ${idx + 1}${dayMatch ? ` - ${dayMatch[0]}` : ""}`,
      background: bg,
      duration: estDur,
      sfx: sfxMap[bg] || "whoosh",
      narration: p,
      camera: { zoomStart: 1.0, zoomEnd: 1.055, shake: lower.includes("chạy") || lower.includes("tấn công") || lower.includes("run") ? 1.4 : 0 },
      actors: noActorsBg
        ? []
        : [
            {
              id: "hero",
              x: 660,
              toX: 770,
              y: actorY,
              toY: actorToY,
              scale: bg === "glass_skybridge" ? 0.96 : 1.16,
              facing: 1,
              pose:
                lower.includes("ngã xuống") || lower.includes("túm lấy chân") || lower.includes("fell down")
                  ? "fallen"
                  : lower.includes("im lặng") || lower.includes("quiet") || lower.includes("静か")
                  ? "shush"
                  : lower.includes("chạy") || lower.includes("run") || lower.includes("走")
                  ? "run"
                  : lower.includes("trốn") || lower.includes("nấp") || lower.includes("hide")
                  ? "crouch"
                  : lower.includes("rón rén") || bg === "stairwell_cutaway"
                  ? "sneak"
                  : "walk",
              expression:
                lower.includes("hoảng") || lower.includes("sợ") || lower.includes("zombie") || lower.includes("cắn") || lower.includes("scared") || lower.includes("ゾンビ")
                  ? "scared"
                  : lower.includes("quyết") || lower.includes("chặn") || lower.includes("determined")
                  ? "determined"
                  : "worried",
              prop: baseProject?.channel?.mascot?.prop || "flashlight",
              flashlightOn: ["hospital_corridor", "supermarket_aisle", "supermarket_storage", "underground_parking", "subway_station", "forest_night"].includes(bg),
              showPill: idx === 0,
            },
          ],
      zombies:
        bg === "stairwell_cutaway"
          ? [
              { x: 1290, toX: 1230, y: 538, scale: 1.05, facing: -1, silhouette: true },
              { x: 1520, toX: 1465, y: 538, scale: 1.05, facing: -1, silhouette: true },
            ]
          : !noActorsBg && (lower.includes("zombie") || lower.includes("cắn") || lower.includes("bóng người") || lower.includes("lảo đảo") || lower.includes("mắt trắng") || lower.includes("xác sống") || lower.includes("ゾンビ"))
          ? [
              { x: 1480, toX: 1360, y: bg === "glass_skybridge" ? 1020 : 825, scale: 1.15, facing: -1, silhouette: bg !== "glass_skybridge" && !lower.includes("đồng phục") && !lower.includes("mắt trắng"), uniform: lower.includes("bảo vệ") || lower.includes("đồng phục") ? "guard" : "normal" },
              { x: 1680, toX: 1580, y: bg === "glass_skybridge" ? 1030 : 825, scale: 1.15, facing: -1, silhouette: true },
            ]
          : [],
      fx:
        lower.includes("báo cháy") || lower.includes("fire alarm")
          ? "fire_alarm"
          : lower.includes("kính vỡ") || lower.includes("glass break") || lower.includes("shatter")
          ? "glass_shatter"
          : lower.includes("rung chuyển") || lower.includes("cú đập") || lower.includes("pounding")
          ? "door_pound"
          : lower.includes("trong bóng tối") || lower.includes("tầng hầm") || lower.includes("pitch dark")
          ? "darkness"
          : "",
    };

    if (dayMatch) {
      scene.dayBanner = { title: dayMatch[0].toUpperCase(), subtitle: "" };
    }
    if (lower.includes("im lặng") || lower.includes("quiet") || lower.includes("静かに")) {
      scene.ruleHeader = lower.includes("quiet") ? "STAY SILENT TO SURVIVE" : lower.includes("静かに") ? "生き残るには静かにしろ" : "MUỐN SỐNG THÌ PHẢI IM LẶNG";
    } else if (lower.includes("thang máy") || lower.includes("elevator") || lower.includes("エレベーター")) {
      scene.ruleHeader = lower.includes("elevator") ? "ELEVATORS ARE DEAD" : lower.includes("エレベーター") ? "エレベーター停止" : "THANG MÁY ĐÃ TẮT";
    }
    if (bg === "infographic_dark") {
      scene.infographic = {
        title: "PHÂN BỔ NGUỒN LỰC SINH TỒN",
        items: [
          { icon: "water", count: 3, color: "#38bdf8", headline: "3 CHAI NƯỚC", detail: "4 NGỤM / NGÀY" },
          { icon: "food", count: 2, color: "#f59e0b", headline: "LƯƠNG KHÔ", detail: "CHIA NHỎ BỮA" },
          { icon: "battery", count: 1, color: "#22c55e", headline: "PIN ĐÈN PIN", detail: "TIẾT KIỆM TỐI ĐA" },
        ],
        footer: "NGUYÊN TẮC SINH TỒN SỐ 1",
      };
    }
    if (bg === "road_escape") {
      scene.poll = {
        optionA: { title: "PHƯƠNG ÁN A", points: ["Nhanh hơn nhưng nhiều rủi ro", "Có thể đụng độ đám zombie"] },
        optionB: { title: "PHƯƠNG ÁN B", points: ["An toàn, ít người hơn", "Tốn thời gian & nhiên liệu"] },
        cta: "VIẾT A HOẶC B VÀO BÌNH LUẬN CHO PHẦN 2!",
      };
    }
    return scene;
  });
}

function buildDirectorPrompt(rawText, knownCast = {}, autoAssets = true) {
  const bgCatalog = BACKGROUND_LIST.map((b) => `- ${b.id}: ${b.name}`).join("\n");
  const extraIds = Object.values(knownCast).map((c) => `"${c.id}" (${c.name} - ${c.role})`).join(", ");
  return `You are a master 2D survival animation director (style: OverSimplified / Kang Sinh Ton 2D cutout survival stories).
Convert the user's story script below into a JSON object with:
1) "cast": any NEW supporting characters appearing in the story (EXCLUDE "hero" and built-in library characters if they already fit).
2) "scenes": full scene-by-scene breakdown.
${
  autoAssets
    ? `3) "customBackgroundRequests": (optional, max 3) array of { "id": "custom_bg_slug", "description": "vivid scene description" } ONLY for special story locations not well-covered by the 41 built-in backgrounds (you may reference these IDs in scenes[].background).
4) "customPropRequests": (optional, max 3) array of { "id": "custom_prop_slug", "description": "vivid hand-held item description" } ONLY for key special story items not in the 6 built-in props (you may reference these IDs in actors[].prop).`
    : ""
}

Keep the EXACT narration language of the input script (Vietnamese, English, or Japanese). Split naturally into scenes (keep the user's paragraphs as scenes, do not drop story content).

ALLOWED built-in background IDs (choose the BEST, most diverse matching background; avoid repeating identical background twice in a row):
${bgCatalog}

BUILT-IN LIBRARY CHARACTERS (REUSE these IDs directly whenever they fit the story role!):
- "hero": Main protagonist mascot
- "doctor": Bác sĩ Lan (female doctor / nurse / medic in white labcoat with glasses & medkit)
- "guard": Chú Hải (older male security guard / police / soldier with cap & crowbar)
- "student_girl": Thảo (young woman / female student / survivor in pink top & white skirt)
${extraIds ? `EXISTING PROJECT CAST: ${extraIds}` : ""}
Plus ANY new character IDs you define in "cast"! Always place matching characters into the exact scenes where they act or speak (non-overlapping x coordinates: e.g. hero at 660, companion 1 at 460, companion 2 at 960 facing -1).

ALLOWED hairStyle: "spiky", "side_part", "messy", "ponytail", "bob", "elder_cap"
ALLOWED outfitStyle: "tactical_hoodie", "hoodie", "jacket", "shirt", "labcoat", "apron", "skirt_top"
ALLOWED accessory: "none", "backpack", "glasses", "scarf", "cap", "headband"
ALLOWED poses: "idle", "walk", "sneak", "run", "shush", "crouch", "point", "fallen"
ALLOWED fx: "", "fire_alarm", "glass_shatter", "darkness", "door_pound"
ALLOWED expressions: "calm", "worried", "scared", "determined", "shocked", "angry"
ALLOWED props: "none", "flashlight", "crowbar", "medkit", "water_bottle", "radio" (plus any IDs from customPropRequests)
ALLOWED sfx: "", "alarm", "footsteps", "heartbeat", "zombie_groan", "radio_static", "door_creak", "day_boom", "engine_rumble", "whoosh"

Return ONLY valid raw JSON (no markdown fences, no commentary) matching this structure:
{
  "cast": [
    { "id": "chef_danh", "name": "Chú Danh", "role": "đầu bếp", "badgeColor": "#b45309", "skinColor": "#e7ba97", "hairStyle": "elder_cap", "hairColor": "#94a3b8", "outfitStyle": "apron", "topColor": "#2563eb", "accentColor": "#f8fafc", "bottomColor": "#1e293b", "accessory": "cap", "prop": "crowbar", "gender": "male" }
  ],
  "customBackgroundRequests": [],
  "customPropRequests": [],
  "scenes": [
    {
      "label": "Short scene title",
      "background": "<valid background id or custom_bg id>",
      "roomLabel": "Optional short sign text in script language",
      "ruleHeader": "Optional dramatic ALL-CAPS survival rule banner on top",
      "dayBanner": null or { "title": "NGÀY 1 / DAY 1 / 1日目", "subtitle": "Optional short location/time" },
      "sfx": "<valid sfx>",
      "narration": "Exact spoken narration text for this scene",
      "actors": [
        { "id": "hero", "x": 650, "toX": 780, "y": 825, "scale": 1.15, "facing": 1, "pose": "walk", "expression": "worried", "prop": "flashlight", "flashlightOn": true, "showPill": false }
      ],
      "zombies": [
        { "x": 1500, "toX": 1380, "y": 825, "scale": 1.12, "facing": -1, "silhouette": true }
      ],
      "infographic": null or { "title": "...", "items": [{"icon":"water","count":3,"color":"#38bdf8","headline":"...","detail":"..."}], "footer": "..." },
      "poll": null or { "optionA": {"title":"...","points":["...","..."]}, "optionB": {"title":"...","points":["...","..."]}, "cta": "..." }
    }
  ]
}

Notes:
- For "stairwell_cutaway", place actors at y: 765 -> toY: 695 and zombies on landing at y: 538.
- For "glass_skybridge", place actors at y: 582 (scale 0.95) and zombies in courtyard below at y: 1020 (silhouette: false).
- For "radio_closeup", "road_escape", and "infographic_dark", keep actors: [] and zombies: [].
- Put showPill: true on hero in Scene 1 and on each library/new supporting character's first appearance.
- If the ending asks viewers to choose A or B, use background "road_escape" and fill "poll".

USER SCRIPT:
${rawText}`;
}

async function discoverOpenAiCompatibleModel(baseUrl, headers) {
  try {
    const resp = await fetch(`${baseUrl}/models`, { headers });
    if (!resp.ok) return null;
    const data = await resp.json();
    const ids = (data?.data || [])
      .map((m) => String(m.id || ""))
      .filter((id) => id && !/(whisper|guard|safeguard|tts|embed|moderation|audio|orpheus|dall-e|sora|transcribe|vision-preview)/i.test(id));
    if (!ids.length) return null;
    const preferredOrder = [
      "openai/gpt-oss-120b",
      "llama-3.3-70b-versatile",
      "qwen/qwen3-32b",
      "openai/gpt-oss-20b",
      "llama-3.1-8b-instant",
      "grok-3-mini",
      "grok-2",
      "gpt-4o-mini",
    ];
    for (const p of preferredOrder) {
      const hit = ids.find((id) => id === p || id.includes(p));
      if (hit) return { picked: hit, all: ids };
    }
    return { picked: ids[0], all: ids };
  } catch {
    return null;
  }
}

async function callProviderRaw(prompt, cfg) {
  const provider = cfg.provider || "free";
  const apiKey = (cfg.apiKey || "").trim();
  const defaults = PROVIDER_DEFAULTS[provider] || {};
  let model = (cfg.model || defaults.model || "").trim();
  const baseUrl = (cfg.baseUrl || defaults.baseUrl || "").replace(/\/+$/, "");

  if (!apiKey && provider !== "openai") {
    throw new Error(`Thiếu API Key cho ${provider}`);
  }

  if (provider === "gemini") {
    const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error?.message || `Gemini HTTP ${resp.status}`);
    cfg._resolvedModel = model;
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }

  if (provider === "openai" || provider === "groq" || provider === "grok") {
    const url = `${baseUrl}/chat/completions`;
    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const doChat = async (m) => {
      const resp = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: m,
          temperature: 0.4,
          messages: [
            { role: "system", content: "You return strictly valid JSON only." },
            { role: "user", content: prompt },
          ],
        }),
      });
      const data = await resp.json();
      return { ok: resp.ok, status: resp.status, data };
    };

    let res = await doChat(model);
    // Auto-discover active model on this account if default model is unavailable/deprecated
    if (!res.ok && /model|exist|access|decommissioned|not found/i.test(res.data?.error?.message || "")) {
      const discovered = await discoverOpenAiCompatibleModel(baseUrl, headers);
      if (discovered && discovered.picked && discovered.picked !== model) {
        model = discovered.picked;
        res = await doChat(model);
        if (res.ok) {
          cfg._resolvedModel = model;
          cfg._availableModels = discovered.all;
        }
      }
    }
    if (!res.ok) throw new Error(res.data?.error?.message || `${provider} HTTP ${res.status}`);
    cfg._resolvedModel = model;
    return res.data?.choices?.[0]?.message?.content || "";
  }

  if (provider === "claude") {
    const url = `${baseUrl}/messages`;
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        temperature: 0.4,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error?.message || `Claude HTTP ${resp.status}`);
    const block = (data?.content || []).find((c) => c.type === "text");
    return block?.text || "";
  }

  throw new Error(`Provider không hỗ trợ: ${provider}`);
}

function parseJsonRobust(raw) {
  let text = String(raw || "").trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  return JSON.parse(text);
}

function sanitizeAiScenes(aiScenes, baseProject, validCastIds = new Set(), validCustomBgIds = new Set(), validCustomPropIds = new Set()) {
  const allowedActors = new Set(["hero", "doctor", "guard", "student_girl", ...validCastIds]);
  const allowedBgs = new Set([...VALID_BG_IDS, ...validCustomBgIds]);
  const allowedProps = new Set([...VALID_PROPS, ...validCustomPropIds]);
  return aiScenes.map((s, idx) => {
    const bg = allowedBgs.has(s.background) ? s.background : "city_street_night";
    const narration = String(s.narration || "").trim();
    const estDur = Math.max(4.5, Math.min(20, Math.round((narration.length / 13.5 + 1.2) * 10) / 10));

    const actors = Array.isArray(s.actors)
      ? s.actors.slice(0, 4).map((a) => ({
          id: allowedActors.has(a.id) ? a.id : "hero",
          x: Number(a.x ?? 680),
          toX: Number(a.toX ?? a.x ?? 760),
          y: Number(a.y ?? (bg === "stairwell_cutaway" ? 765 : bg === "glass_skybridge" ? 582 : 825)),
          toY: a.toY !== undefined ? Number(a.toY) : undefined,
          scale: Number(a.scale ?? (bg === "glass_skybridge" ? 0.96 : 1.15)),
          facing: Number(a.facing) === -1 ? -1 : 1,
          pose: VALID_POSES.has(a.pose) ? a.pose : "walk",
          expression: VALID_EXPRESSIONS.has(a.expression) ? a.expression : "worried",
          prop: allowedProps.has(a.prop) ? a.prop : baseProject?.channel?.mascot?.prop || "flashlight",
          flashlightOn: Boolean(a.flashlightOn),
          showPill: Boolean(a.showPill),
        }))
      : [];

    const zombies = Array.isArray(s.zombies)
      ? s.zombies.slice(0, 8).map((z) => ({
          x: Number(z.x ?? 1480),
          toX: Number(z.toX ?? Number(z.x ?? 1480) - 70),
          y: Number(z.y ?? (bg === "stairwell_cutaway" ? 538 : bg === "glass_skybridge" ? 1020 : 825)),
          scale: Number(z.scale ?? 1.12),
          facing: Number(z.facing) === 1 ? 1 : -1,
          silhouette: z.silhouette !== false,
          uniform: z.uniform === "guard" ? "guard" : "normal",
        }))
      : [];

    const out = {
      id: `scene-${idx + 1}`,
      label: String(s.label || `Cảnh ${idx + 1}`),
      background: bg,
      roomLabel: s.roomLabel ? String(s.roomLabel) : "",
      floorLabel: s.floorLabel ? String(s.floorLabel) : s.roomLabel ? String(s.roomLabel) : "",
      ruleHeader: s.ruleHeader ? String(s.ruleHeader) : "",
      fx: VALID_FX.has(s.fx) ? s.fx : "",
      duration: estDur,
      sfx: VALID_SFX.has(s.sfx) ? s.sfx : "whoosh",
      narration,
      camera: { zoomStart: 1.0, zoomEnd: 1.055 },
      actors,
      zombies,
    };

    if (s.dayBanner && s.dayBanner.title) {
      out.dayBanner = { title: String(s.dayBanner.title), subtitle: String(s.dayBanner.subtitle || "") };
    }
    if (s.infographic && Array.isArray(s.infographic.items) && s.infographic.items.length) {
      out.infographic = s.infographic;
    }
    if (s.poll && s.poll.optionA && s.poll.optionB) {
      out.poll = s.poll;
    }
    return out;
  });
}

export async function testAiConnection(cfg) {
  if (!cfg || cfg.provider === "free" || (!cfg.apiKey && cfg.provider !== "openai")) {
    return { ok: true, mode: "free", message: "Đang dùng chế độ cơ bản (Offline, không cần API Key)." };
  }
  const workCfg = { ...cfg };
  const raw = await callProviderRaw('Return JSON: {"ok": true, "greeting": "ready"}', workCfg);
  const parsed = parseJsonRobust(raw);
  const usedModel = workCfg._resolvedModel || workCfg.model || PROVIDER_DEFAULTS[workCfg.provider]?.model;
  return {
    ok: Boolean(parsed),
    mode: workCfg.provider,
    resolvedModel: usedModel,
    message: `Kết nối thành công tới ${workCfg.provider.toUpperCase()} (Model: ${usedModel})!`,
  };
}

/**
 * Smartly places BOTH built-in library characters (doctor, guard, student_girl) AND custom project cast
 * into scenes matching their names, roles, or group interactions, and optionally generates custom SVG
 * backgrounds & props for special locations/items not covered by the 41 built-in templates.
 */
function attachLibraryCharactersAndAssets(scenes, cast, baseProject, autoAssets = true) {
  const customBackgrounds = {};
  const customProps = {};
  const existingCast = { ...(baseProject?.cast || {}), ...(cast || {}) };
  const castEntries = Object.values(existingCast);
  const introduced = new Set();

  // Built-in library character keyword triggers
  const libraryRules = [
    { id: "doctor", prop: "medkit", kw: ["bác sĩ", "y tá", "cấp cứu", "sơ cứu", "vết thương", "kho thuốc", "doctor", "nurse", "medic", "医者", "看護師"] },
    { id: "guard", prop: "crowbar", kw: ["bảo vệ", "cảnh sát", "quân nhân", "lính gác", "an ninh", "cổng sau", "guard", "police", "soldier", "警備", "警察"] },
    { id: "student_girl", prop: "water_bottle", kw: ["cô gái", "nữ sinh", "sinh viên", "bạn gái", "cô ấy", "rich girl", "student", "girl", "女子", "彼女"] },
  ];

  // Special custom SVG background triggers (outside 41 built-in templates)
  const specialBgTriggers = [
    { key: "lab", name: "Phòng thí nghiệm Virus", kw: ["phòng thí nghiệm", "thí nghiệm", "ống nghiệm virus", "laboratory", "bio lab", "研究所"] },
    { key: "heli", name: "Khoang trực thăng cứu hộ", kw: ["trong trực thăng", "khoang trực thăng", "máy bay cứu hộ", "inside helicopter", "ヘリの中"] },
    { key: "harbor", name: "Cầu cảng tàu thủy đêm", kw: ["cầu cảng", "bến cảng", "tàu thủy", "bến tàu", "harbor", "dock", "港"] },
  ];

  // Special custom SVG prop triggers (outside 6 built-in props)
  const specialPropTriggers = [
    { key: "vial", name: "Ống nghiệm thuốc giải", kw: ["ống nghiệm", "thuốc giải", "huyết thanh", "antidote", "serum", "vial", "ワクチン"] },
    { key: "extinguisher", name: "Bình cứu hỏa", kw: ["bình cứu hỏa", "cứu hỏa", "fire extinguisher", "消火器"] },
    { key: "blade", name: "Dao rựa sinh tồn", kw: ["dao rựa", "con dao", "cái rìu", "machete", "axe", "knife", "ナイフ"] },
    { key: "megaphone", name: "Loa phát thanh", kw: ["loa phát thanh", "cái loa", "dụ zombie bằng loa", "megaphone", "boombox", "スピーカー"] },
    { key: "keycard", name: "Thẻ từ bảo mật", kw: ["thẻ từ", "thẻ khóa", "chìa khóa từ", "keycard", "カードキー"] },
    { key: "flare", name: "Pháo sáng cầu cứu", kw: ["pháo sáng", "bắn pháo", "flare", "発炎筒"] },
  ];

  const createdBgByKey = {};
  const createdPropByKey = {};

  scenes.forEach((sc, sIdx) => {
    const lower = (sc.narration || "").toLowerCase();

    // 1. Auto-create custom SVG background if scene describes a special location outside the 41 templates
    if (autoAssets) {
      for (const trig of specialBgTriggers) {
        if (trig.kw.some((k) => lower.includes(k))) {
          if (!createdBgByKey[trig.key] && Object.keys(customBackgrounds).length < 3) {
            const bgId = `custom_bg_${trig.key}_${Date.now().toString().slice(-3)}`;
            createdBgByKey[trig.key] = {
              id: bgId,
              name: trig.name,
              svg: sanitizeSvg(freeGenerateCustomBackgroundSvg(trig.name)),
            };
            customBackgrounds[bgId] = createdBgByKey[trig.key];
          }
          if (createdBgByKey[trig.key]) {
            sc.background = createdBgByKey[trig.key].id;
            sc.roomLabel = trig.name.toUpperCase();
          }
          break;
        }
      }
    }

    if (!sc.actors || !sc.actors.length) return;

    // 2. Auto-create & equip special custom SVG prop if mentioned in this scene
    if (autoAssets) {
      for (const pt of specialPropTriggers) {
        if (pt.kw.some((k) => lower.includes(k))) {
          if (!createdPropByKey[pt.key] && Object.keys(customProps).length < 3) {
            const propId = `custom_prop_${pt.key}_${Date.now().toString().slice(-3)}`;
            createdPropByKey[pt.key] = {
              id: propId,
              name: pt.name,
              svg: sanitizeSvg(freeGenerateCustomPropSvg(pt.name)),
            };
            customProps[propId] = createdPropByKey[pt.key];
          }
          if (createdPropByKey[pt.key] && sc.actors[0]) {
            sc.actors[0].prop = createdPropByKey[pt.key].id;
          }
          break;
        }
      }
    }

    const addCompanion = (id, propName = "none") => {
      if (sc.actors.length >= 3 || sc.actors.some((a) => a.id === id)) return;
      const base = sc.actors[0];
      const slot = sc.actors.length; // 1 = behind hero on left, 2 = facing hero on right
      const offsetX = slot === 1 ? -170 : 250;
      const isStairs = sc.background === "stairwell_cutaway";
      sc.actors.push({
        id,
        x: Math.max(220, Math.min(1420, (base.x || 660) + offsetX)),
        toX: Math.max(240, Math.min(1440, (base.toX || base.x || 760) + offsetX)),
        y: isStairs ? (base.y || 765) + 85 : base.y || 825,
        toY: isStairs && base.toY !== undefined ? base.toY + 85 : base.toY,
        scale: (base.scale || 1.15) * 0.96,
        facing: slot === 2 && !isStairs ? -1 : base.facing || 1,
        pose: base.pose || "walk",
        expression: base.expression || "worried",
        prop: propName || "none",
        showPill: !introduced.has(id),
      });
      introduced.add(id);
    };

    // 3a. Match custom cast characters by name or role keyword
    for (const npc of castEntries) {
      const shortName = npc.name.split(" ").pop().toLowerCase();
      const roleWord = (npc.role || "").split("·")[0].trim().toLowerCase();
      if (
        lower.includes(npc.name.toLowerCase()) ||
        (shortName.length >= 3 && lower.includes(shortName)) ||
        (roleWord.length >= 4 && lower.includes(roleWord))
      ) {
        addCompanion(npc.id, npc.prop);
      }
    }

    // 3b. Match built-in library characters when story mentions their archetype
    for (const lr of libraryRules) {
      if (lr.kw.some((k) => lower.includes(k))) {
        addCompanion(lr.id, lr.prop);
      }
    }

    // 3c. If scene mentions group survival ("chúng tôi", "cả hai", "nhóm người", "sáu người", "we", "together", "私たち")
    if (
      sc.actors.length === 1 &&
      sIdx > 0 &&
      /(chúng tôi|cả hai|cả nhóm|nhóm người|sáu người|mọi người|đồng đội|together|we |group|私たち|みんな)/i.test(lower)
    ) {
      const preferred = castEntries[0]?.id || "doctor";
      const second = castEntries[1]?.id || "guard";
      addCompanion(preferred, castEntries[0]?.prop || "medkit");
      if (/(cả nhóm|nhóm người|sáu người|mọi người|group|みんな)/i.test(lower)) {
        addCompanion(second, castEntries[1]?.prop || "crowbar");
      }
    }
  });

  return { customBackgrounds, customProps };
}

export async function directStoryboardWithAi(rawText, baseProject, cfg, options = {}) {
  const autoAssets = options.autoAssets !== false;
  const provider = cfg?.provider || "free";
  const hasKey = Boolean((cfg?.apiKey || "").trim());

  if (provider === "free" || (!hasKey && provider !== "openai")) {
    const cast = freeExtractCastFromScript(rawText, baseProject);
    const scenes = freeConvertScriptToScenes(rawText, baseProject);
    const { customBackgrounds, customProps } = attachLibraryCharactersAndAssets(scenes, cast, baseProject, autoAssets);
    const tempProj = { ...baseProject, scenes, cast, customBackgrounds, customProps };
    const thumbConcepts = freeGenerateThumbnailConcepts(tempProj);
    return {
      mode: "free",
      cast,
      customBackgrounds,
      customProps,
      thumbnail: thumbConcepts[0] || null,
      thumbnailConcepts: thumbConcepts,
      scenes,
    };
  }

  try {
    const prompt = buildDirectorPrompt(rawText, baseProject?.cast || {}, autoAssets);
    const raw = await callProviderRaw(prompt, cfg);
    const parsed = parseJsonRobust(raw);
    if (!parsed || !Array.isArray(parsed.scenes) || !parsed.scenes.length) {
      throw new Error("AI trả về JSON không có danh sách scenes");
    }

    const newCast = {};
    const rawCast = Array.isArray(parsed.cast) ? parsed.cast : parsed.cast && typeof parsed.cast === "object" ? Object.values(parsed.cast) : [];
    for (const c of rawCast.slice(0, 8)) {
      const spec = sanitizeCastSpec(c);
      newCast[spec.id] = spec;
    }

    // Generate requested custom SVG backgrounds & props via the same AI provider (capped at 4 each)
    const customBackgrounds = {};
    const customProps = {};
    if (autoAssets) {
      const bgReqs = Array.isArray(parsed.customBackgroundRequests) ? parsed.customBackgroundRequests.slice(0, 4) : [];
      for (const req of bgReqs) {
        if (!req?.description) continue;
        const r = await generateCustomBackground(req.description, baseProject, cfg);
        if (r?.background) {
          const targetId = req.id ? slugifyId(req.id, "custom_bg") : r.background.id;
          r.background.id = targetId;
          customBackgrounds[targetId] = r.background;
        }
      }
      const propReqs = Array.isArray(parsed.customPropRequests) ? parsed.customPropRequests.slice(0, 4) : [];
      for (const req of propReqs) {
        if (!req?.description) continue;
        const r = await generateCustomProp(req.description, baseProject, cfg);
        if (r?.prop) {
          const targetId = req.id ? slugifyId(req.id, "custom_prop") : r.prop.id;
          r.prop.id = targetId;
          customProps[targetId] = r.prop;
        }
      }
    }

    const allCastIds = new Set([...Object.keys(baseProject?.cast || {}), ...Object.keys(newCast)]);
    const allCustomBgIds = new Set([...Object.keys(baseProject?.customBackgrounds || {}), ...Object.keys(customBackgrounds)]);
    const allCustomPropIds = new Set([...Object.keys(baseProject?.customProps || {}), ...Object.keys(customProps)]);
    const scenes = sanitizeAiScenes(parsed.scenes, baseProject, allCastIds, allCustomBgIds, allCustomPropIds);

    // Also auto-generate a matching high-CTR Thumbnail with the real AI!
    const tempProj = { ...baseProject, scenes, cast: { ...(baseProject?.cast || {}), ...newCast }, customBackgrounds, customProps };
    const thumbRes = await generateThumbnailConcepts(tempProj, cfg);

    return {
      mode: provider,
      model: cfg.model || PROVIDER_DEFAULTS[provider]?.model,
      cast: newCast,
      customBackgrounds,
      customProps,
      thumbnail: thumbRes.concepts?.[0] || null,
      thumbnailConcepts: thumbRes.concepts || [],
      scenes,
    };
  } catch (err) {
    // Graceful fallback to free director with library character placement & auto assets
    const cast = freeExtractCastFromScript(rawText, baseProject);
    const scenes = freeConvertScriptToScenes(rawText, baseProject);
    const { customBackgrounds, customProps } = attachLibraryCharactersAndAssets(scenes, cast, baseProject, autoAssets);
    const tempProj = { ...baseProject, scenes, cast, customBackgrounds, customProps };
    const thumbConcepts = freeGenerateThumbnailConcepts(tempProj);
    return {
      mode: "free-fallback",
      warning: `API ${provider} lỗi (${err.message}) → đã tự chuyển về bộ chia cảnh cơ bản (không dùng AI thật).`,
      cast,
      customBackgrounds,
      customProps,
      thumbnail: thumbConcepts[0] || null,
      thumbnailConcepts: thumbConcepts,
      scenes,
    };
  }
}

/* ============================================================================
 * 1. AI HIGH-CTR THUMBNAIL DESIGNER (3 clickable viral variants)
 * ========================================================================== */

function freeGenerateThumbnailConcepts(project) {
  const title = String(project?.title || "30 Ngày Sinh Tồn");
  const script = (project?.scenes || []).map((s) => s.narration || "").join(" ");
  const lower = (title + " " + script).toLowerCase();

  // Detect primary setting & best matching backdrop
  const firstBg = project?.scenes?.[0]?.background || "hospital_corridor";
  let placeShort = "KHU CÁCH LY";
  if (lower.includes("siêu thị")) placeShort = "SIÊU THỊ TỐI";
  else if (lower.includes("bệnh viện")) placeShort = "BỆNH VIỆN MA";
  else if (lower.includes("trường") || lower.includes("đại học")) placeShort = "TRƯỜNG ĐẠI HỌC";
  else if (lower.includes("sân bay")) placeShort = "SÂN BAY ĐÊM";
  else if (lower.includes("chung cư")) placeShort = "TẦNG 21 CHUNG CƯ";
  else if (lower.includes("tàu điện") || lower.includes("ga tàu")) placeShort = "GA TÀU NGẦM";
  else if (lower.includes("hầm gửi xe")) placeShort = "HẦM GỬI XE B2";
  else if (lower.includes("bão tuyết")) placeShort = "BÃO TUYẾT -40°C";

  const dayMatch = (title + " " + script).match(/(\d+)\s*ngày/i);
  const days = dayMatch ? dayMatch[1] : "30";
  const partMatch = title.match(/phần\s*\d+/i);
  const partBadge = partMatch ? partMatch[0].toUpperCase() : "PHẦN 1";

  const secondBg = project?.scenes?.find((s) => s.background !== firstBg && s.background !== "infographic_dark")?.background || "stairwell_cutaway";

  return [
    {
      styleName: "🔥 Góc 1: Kịch tính Sinh Tử (CTR cao)",
      accentTheme: "danger",
      background: firstBg,
      topTag: "ZOMBIE BÙNG PHÁT",
      line1: `${days} NGÀY KẸT`,
      line2: placeShort,
      subBadge: "KHÔNG LỐI THOÁT · 23:45",
      partBadge,
      heroPose: "point",
      heroExpression: "scared",
      heroProp: "flashlight",
    },
    {
      styleName: "⏱️ Góc 2: Áp lực Đếm Ngược & Tài Nguyên",
      accentTheme: "toxic",
      background: secondBg,
      topTag: "SINH TỒN THỰC TẾ",
      line1: "CHỈ CÒN 3 CHAI",
      line2: `TRỤ ${days} NGÀY?`,
      subBadge: "NGÀY 01 · MẤT ĐIỆN TOÀN KHU",
      partBadge,
      heroPose: "shush",
      heroExpression: "worried",
      heroProp: "water_bottle",
    },
    {
      styleName: "🕵️ Góc 3: Bí Ẩn & Plot Twist",
      accentTheme: "amber",
      background: lower.includes("tuyết") ? "snowstorm_street" : "glass_skybridge",
      topTag: "ĐỪNG PHÁT TIẾNG ĐỘNG",
      line1: "CHỈ MÌNH BẠN",
      line2: "SỐNG SÓT?",
      subBadge: "NGHE THẤY SÓNG RADIO 87.5",
      partBadge,
      heroPose: "sneak",
      heroExpression: "shocked",
      heroProp: "crowbar",
    },
  ];
}

export async function generateThumbnailConcepts(project, cfg = DEFAULT_AI_CONFIG) {
  const provider = cfg?.provider || "free";
  const hasKey = Boolean((cfg?.apiKey || "").trim());

  if (provider === "free" || (!hasKey && provider !== "openai")) {
    return { mode: "free", concepts: freeGenerateThumbnailConcepts(project) };
  }

  const scriptSummary = (project?.scenes || [])
    .slice(0, 12)
    .map((s, i) => `Scene ${i + 1} (${s.background}): ${s.narration || ""}`)
    .join("\n");
  const allBgIds = [...BACKGROUND_LIST.map((b) => b.id), ...Object.keys(project?.customBackgrounds || {})];
  const allPropIds = [...VALID_PROPS, ...Object.keys(project?.customProps || {})];

  const prompt = `You are a YouTube CTR Thumbnail strategist for viral 2D survival animation channels (like Kang Sinh Ton / OverSimplified).
Create 3 distinct, high-CTR Thumbnail concepts for this video in the SAME language as the script/title.
Each headline (line1 & line2) MUST be ultra-punchy, 2 to 4 words MAX (big readable text on mobile!).

Allowed background IDs: ${allBgIds.join(", ")}
Allowed heroProp IDs: ${allPropIds.join(", ")}
Allowed heroPose: "point", "shush", "sneak", "idle", "run"
Allowed heroExpression: "scared", "shocked", "worried", "determined"
Allowed accentTheme: "danger", "toxic", "ice", "amber"

Return ONLY valid JSON:
{
  "concepts": [
    {
      "styleName": "Short label describing the hook angle",
      "accentTheme": "danger",
      "background": "<valid bg id>",
      "topTag": "2-3 words red/top badge",
      "line1": "2-4 words BIG HOOK LINE 1",
      "line2": "2-4 words BIG HOOK LINE 2",
      "subBadge": "Short tension stat or timer",
      "partBadge": "PHẦN 1 or PART 1",
      "heroPose": "point",
      "heroExpression": "scared",
      "heroProp": "flashlight"
    }
  ]
}

VIDEO TITLE: ${project?.title || ""}
SCRIPT EXCERPT:
${scriptSummary}`;

  try {
    const raw = await callProviderRaw(prompt, cfg);
    const parsed = parseJsonRobust(raw);
    const list = Array.isArray(parsed?.concepts) ? parsed.concepts.slice(0, 3) : [];
    if (!list.length) throw new Error("AI không trả về danh sách concepts");
    const validBgSet = new Set(allBgIds);
    const validPropSet = new Set(allPropIds);
    const clean = list.map((c, idx) => ({
      styleName: String(c.styleName || `Phương án ${idx + 1}`),
      accentTheme: ["danger", "toxic", "ice", "amber"].includes(c.accentTheme) ? c.accentTheme : "danger",
      background: validBgSet.has(c.background) ? c.background : "hospital_corridor",
      topTag: String(c.topTag || "ZOMBIE BÙNG PHÁT").slice(0, 28),
      line1: String(c.line1 || "30 NGÀY KẸT").slice(0, 24),
      line2: String(c.line2 || "KHÔNG LỐI THOÁT").slice(0, 24),
      subBadge: String(c.subBadge || "").slice(0, 34),
      partBadge: String(c.partBadge || "PHẦN 1").slice(0, 14),
      heroPose: VALID_POSES.has(c.heroPose) ? c.heroPose : "point",
      heroExpression: VALID_EXPRESSIONS.has(c.heroExpression) ? c.heroExpression : "scared",
      heroProp: validPropSet.has(c.heroProp) ? c.heroProp : "flashlight",
    }));
    return { mode: provider, concepts: clean };
  } catch (err) {
    return {
      mode: "free-fallback",
      warning: `API ${provider} lỗi (${err.message}) → đã tạo 3 phương án Thumbnail miễn phí.`,
      concepts: freeGenerateThumbnailConcepts(project),
    };
  }
}

/* ============================================================================
 * 2. AI CUSTOM 2D VECTOR BACKGROUND GENERATOR (1920x1080 SVG)
 * ========================================================================== */

function freeGenerateCustomBackgroundSvg(description) {
  const text = String(description || "Khu vực bí ẩn").trim();
  const lower = text.toLowerCase();
  const signText = text.toUpperCase().slice(0, 28).replace(/[<>&"]/g, "");

  let skyTop = "#0d1321";
  let wall = "#2b3545";
  let floor = "#1a202c";
  let accent = "#f59e0b";
  let extras = "";

  if (lower.includes("phòng thí nghiệm") || lower.includes("lab") || lower.includes("virus") || lower.includes("thuốc giải")) {
    wall = "#1c2b33"; floor = "#121c22"; accent = "#22c55e";
    extras = `
      <rect x="260" y="260" width="220" height="440" rx="18" fill="#06291c" stroke="#0b0d12" stroke-width="6"/>
      <rect x="290" y="310" width="160" height="340" rx="10" fill="#22c55e" fill-opacity="0.35" stroke="#4ade80" stroke-width="4"/>
      <circle cx="350" cy="480" r="14" fill="#86efac" fill-opacity="0.7"/>
      <circle cx="400" cy="410" r="10" fill="#86efac" fill-opacity="0.6"/>
      <rect x="1420" y="260" width="220" height="440" rx="18" fill="#06291c" stroke="#0b0d12" stroke-width="6"/>
      <rect x="1450" y="310" width="160" height="340" rx="10" fill="#22c55e" fill-opacity="0.35" stroke="#4ade80" stroke-width="4"/>
      <rect x="640" y="610" width="640" height="210" fill="#334155" stroke="#0b0d12" stroke-width="5"/>
      <rect x="760" y="510" width="24" height="100" rx="10" fill="#22c55e" stroke="#0b0d12" stroke-width="4"/>
      <rect x="810" y="520" width="24" height="90" rx="10" fill="#38bdf8" stroke="#0b0d12" stroke-width="4"/>
    `;
  } else if (lower.includes("trực thăng") || lower.includes("máy bay") || lower.includes("helicopter") || lower.includes("plane")) {
    wall = "#2c343d"; floor = "#1f242b"; accent = "#ef4444";
    extras = `
      <rect x="160" y="210" width="440" height="290" rx="45" fill="#0b132b" stroke="#0b0d12" stroke-width="10"/>
      <rect x="740" y="210" width="440" height="290" rx="45" fill="#0b132b" stroke="#0b0d12" stroke-width="10"/>
      <rect x="1320" y="210" width="440" height="290" rx="45" fill="#0b132b" stroke="#0b0d12" stroke-width="10"/>
      <rect x="180" y="610" width="1560" height="110" fill="#374151" stroke="#0b0d12" stroke-width="6"/>
      <circle cx="960" cy="120" r="24" fill="#ef4444" stroke="#0b0d12" stroke-width="5"/>
    `;
  } else if (lower.includes("cầu cảng") || lower.includes("tàu thủy") || lower.includes("biển") || lower.includes("harbor") || lower.includes("ship")) {
    wall = "#0f1e33"; floor = "#272e3a"; accent = "#38bdf8";
    extras = `
      <rect x="0" y="540" width="1920" height="280" fill="#163552"/>
      <rect x="1120" y="340" width="660" height="240" fill="#334155" stroke="#0b0d12" stroke-width="6"/>
      <rect x="1180" y="260" width="180" height="80" fill="#991b1b" stroke="#0b0d12" stroke-width="5"/>
      <rect x="1400" y="260" width="180" height="80" fill="#1d4ed8" stroke="#0b0d12" stroke-width="5"/>
      <circle cx="320" cy="190" r="54" fill="#fef9c3"/>
    `;
  } else {
    // Rich moody industrial/architectural room customized to description
    extras = `
      <rect x="160" y="180" width="380" height="310" fill="#0b132b" stroke="#0b0d12" stroke-width="8"/>
      <line x1="350" y1="180" x2="350" y2="490" stroke="#1e293b" stroke-width="8"/>
      <line x1="160" y1="335" x2="540" y2="335" stroke="#1e293b" stroke-width="8"/>
      <rect x="1360" y="380" width="220" height="440" fill="#4a3324" stroke="#0b0d12" stroke-width="6"/>
      <circle cx="1548" cy="610" r="9" fill="#cbd5e1" stroke="#0b0d12" stroke-width="3"/>
      <rect x="660" y="640" width="520" height="180" fill="#334155" stroke="#0b0d12" stroke-width="5"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
    <defs>
      <linearGradient id="bgG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="100%" stop-color="${wall}"/>
      </linearGradient>
      <radialGradient id="vig" cx="50%" cy="48%" r="65%">
        <stop offset="40%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#04060a" stop-opacity="0.62"/>
      </radialGradient>
    </defs>
    <rect width="1920" height="820" fill="url(#bgG)"/>
    <rect y="560" width="1920" height="14" fill="${accent}" fill-opacity="0.7"/>
    ${extras}
    <rect y="820" width="1920" height="260" fill="${floor}"/>
    <line x1="0" y1="820" x2="1920" y2="820" stroke="#0b0d12" stroke-width="6"/>
    <rect x="620" y="72" width="680" height="68" rx="10" fill="#0f172a" stroke="${accent}" stroke-width="4"/>
    <text x="960" y="116" text-anchor="middle" fill="#f8fafc" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="30">${signText}</text>
    <rect width="1920" height="1080" fill="url(#vig)"/>
  </svg>`;
}

export async function generateCustomBackground(description, project = {}, cfg = DEFAULT_AI_CONFIG) {
  const name = String(description || "Bối cảnh tùy chỉnh").trim();
  const id = `custom_bg_${slugifyId(name, "bg")}_${Date.now().toString().slice(-3)}`;
  const provider = cfg?.provider || "free";
  const hasKey = Boolean((cfg?.apiKey || "").trim());

  if (provider === "free" || (!hasKey && provider !== "openai")) {
    return {
      mode: "free",
      background: { id, name, svg: sanitizeSvg(freeGenerateCustomBackgroundSvg(name)) },
    };
  }

  const prompt = `You are a 2D flat-vector background artist for a dark survival cartoon series (like OverSimplified / Kang Sinh Ton).
Design a rich, atmospheric 1920x1080 SVG backdrop for this scene: "${name}"

STRICT RULES:
- Must be a valid standalone <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">...</svg>
- Dark moody survival palette (charcoal, slate blue, muted browns/greens) with thick "#0b0d12" outlines (stroke-width 4 to 7).
- IMPORTANT: Put the ground/floor horizon line at y="820" (floor rect y="820" height="260") so 2D cartoon characters standing at y=825 look grounded!
- Leave the middle-lower area (x=450..1150, y=520..820) clean enough so characters standing in front remain clearly visible.
- Include atmospheric details: windows, lighting glow/gradients, props, and an optional crisp location sign matching the scene language.
- NO <script>, NO external URLs, NO <image> tags.

Return ONLY valid JSON:
{
  "name": "Short display name (max 36 chars)",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 1920 1080\\" width=\\"1920\\" height=\\"1080\\">...</svg>"
}`;

  try {
    const raw = await callProviderRaw(prompt, cfg);
    const parsed = parseJsonRobust(raw);
    const cleanSvg = sanitizeSvg(parsed?.svg || "");
    if (!cleanSvg || cleanSvg.length < 80) throw new Error("SVG không hợp lệ");
    return {
      mode: provider,
      background: { id, name: String(parsed?.name || name).slice(0, 40), svg: cleanSvg },
    };
  } catch (err) {
    return {
      mode: "free-fallback",
      warning: `API ${provider} lỗi (${err.message}) → đã dựng bối cảnh SVG 2D bằng chế độ miễn phí.`,
      background: { id, name, svg: sanitizeSvg(freeGenerateCustomBackgroundSvg(name)) },
    };
  }
}

/* ============================================================================
 * 3. AI CUSTOM 2D VECTOR PROP / ITEM GENERATOR (120x120 SVG)
 * ========================================================================== */

function freeGenerateCustomPropSvg(description) {
  const lower = String(description || "").toLowerCase();

  if (lower.includes("ống nghiệm") || lower.includes("thuốc giải") || lower.includes("vial") || lower.includes("antidote") || lower.includes("serum")) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <g transform="rotate(-18 60 60)">
        <rect x="44" y="18" width="32" height="84" rx="14" fill="#0f172a" stroke="#0b0d12" stroke-width="6"/>
        <rect x="49" y="48" width="22" height="48" rx="9" fill="#22d3ee"/>
        <circle cx="56" cy="70" r="4" fill="#ecfeff"/>
        <circle cx="64" cy="58" r="3" fill="#ecfeff"/>
        <rect x="40" y="12" width="40" height="14" rx="4" fill="#94a3b8" stroke="#0b0d12" stroke-width="5"/>
      </g>
    </svg>`;
  }
  if (lower.includes("cứu hỏa") || lower.includes("bình") || lower.includes("extinguisher")) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <rect x="38" y="34" width="44" height="72" rx="14" fill="#dc2626" stroke="#0b0d12" stroke-width="6"/>
      <rect x="48" y="54" width="24" height="26" rx="4" fill="#fef08a" stroke="#0b0d12" stroke-width="4"/>
      <rect x="52" y="20" width="16" height="16" fill="#334155" stroke="#0b0d12" stroke-width="5"/>
      <path d="M52 24 L26 36 L26 60" fill="none" stroke="#0b0d12" stroke-width="8" stroke-linecap="round"/>
    </svg>`;
  }
  if (lower.includes("dao") || lower.includes("rìu") || lower.includes("kiếm") || lower.includes("machete") || lower.includes("axe") || lower.includes("knife")) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <g transform="rotate(-32 60 60)">
        <path d="M52 14 L74 14 L70 74 L52 74 Z" fill="#cbd5e1" stroke="#0b0d12" stroke-width="6" stroke-linejoin="round"/>
        <rect x="48" y="72" width="26" height="36" rx="6" fill="#78350f" stroke="#0b0d12" stroke-width="6"/>
      </g>
    </svg>`;
  }
  if (lower.includes("loa") || lower.includes("megaphone") || lower.includes("boombox") || lower.includes("speaker")) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <polygon points="34,48 92,22 92,86 34,66" fill="#f59e0b" stroke="#0b0d12" stroke-width="6" stroke-linejoin="round"/>
      <rect x="20" y="44" width="20" height="26" rx="5" fill="#334155" stroke="#0b0d12" stroke-width="5"/>
      <rect x="34" y="66" width="14" height="32" rx="4" fill="#1e293b" stroke="#0b0d12" stroke-width="5"/>
      <path d="M100,40 Q112,54 100,68" fill="none" stroke="#facc15" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
  }
  if (lower.includes("thẻ") || lower.includes("chìa") || lower.includes("key")) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <rect x="20" y="32" width="80" height="54" rx="10" fill="#f8fafc" stroke="#0b0d12" stroke-width="6"/>
      <rect x="20" y="44" width="80" height="14" fill="#dc2626"/>
      <rect x="30" y="64" width="24" height="12" rx="3" fill="#f59e0b" stroke="#0b0d12" stroke-width="3"/>
    </svg>`;
  }
  if (lower.includes("pháo") || lower.includes("lửa") || lower.includes("flare") || lower.includes("torch")) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <rect x="48" y="46" width="24" height="60" rx="6" fill="#dc2626" stroke="#0b0d12" stroke-width="6"/>
      <path d="M60 10 C42 28, 42 44, 60 48 C78 44, 78 28, 60 10 Z" fill="#facc15" stroke="#ea580c" stroke-width="5"/>
    </svg>`;
  }

  // Generic tactical survival supply crate / gear item
  const label = String(description || "GEAR").trim().slice(0, 6).toUpperCase().replace(/[<>&"]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <rect x="18" y="30" width="84" height="64" rx="12" fill="#0d9488" stroke="#0b0d12" stroke-width="6"/>
    <rect x="42" y="18" width="36" height="16" rx="5" fill="#334155" stroke="#0b0d12" stroke-width="5"/>
    <rect x="28" y="48" width="64" height="28" rx="6" fill="#fef08a" stroke="#0b0d12" stroke-width="4"/>
    <text x="60" y="68" text-anchor="middle" fill="#0b0d12" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="18">${label}</text>
  </svg>`;
}

export async function generateCustomProp(description, project = {}, cfg = DEFAULT_AI_CONFIG) {
  const name = String(description || "Vật phẩm sinh tồn").trim();
  const id = `custom_prop_${slugifyId(name, "item")}_${Date.now().toString().slice(-3)}`;
  const provider = cfg?.provider || "free";
  const hasKey = Boolean((cfg?.apiKey || "").trim());

  if (provider === "free" || (!hasKey && provider !== "openai")) {
    return {
      mode: "free",
      prop: { id, name, svg: sanitizeSvg(freeGenerateCustomPropSvg(name)) },
    };
  }

  const prompt = `You are a 2D cartoon prop illustrator for a survival animation channel.
Draw a crisp, immediately recognizable flat-2D vector icon of this hand-held survival item: "${name}"

STRICT RULES:
- Valid standalone <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">...</svg>
- Transparent background (no full-canvas background rect).
- Bold thick "#0b0d12" outlines (stroke-width="5" or "6") and bright readable colors so it pops on dark scenes!
- NO <script>, NO external URLs.

Return ONLY valid JSON:
{
  "name": "Short item name (max 26 chars)",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 120 120\\" width=\\"120\\" height=\\"120\\">...</svg>"
}`;

  try {
    const raw = await callProviderRaw(prompt, cfg);
    const parsed = parseJsonRobust(raw);
    const cleanSvg = sanitizeSvg(parsed?.svg || "");
    if (!cleanSvg || cleanSvg.length < 50) throw new Error("SVG prop không hợp lệ");
    return {
      mode: provider,
      prop: { id, name: String(parsed?.name || name).slice(0, 30), svg: cleanSvg },
    };
  } catch (err) {
    return {
      mode: "free-fallback",
      warning: `API ${provider} lỗi (${err.message}) → đã tạo vật phẩm SVG 2D bằng chế độ miễn phí.`,
      prop: { id, name, svg: sanitizeSvg(freeGenerateCustomPropSvg(name)) },
    };
  }
}
