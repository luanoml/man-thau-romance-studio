/**
 * Convert ANY first-person story JSON (VN or JP) + clean 16:9 Light-Novel Anime CGs
 * into a manga-studio v2 script JSON:
 *   - Single warm cohesive storyteller (Ngọc Linh VN / ja-JP-NanamiNeural JP)
 *   - True 2-layer separate animated transparent bubbles
 *   - Viral 5–10s cut cadence (4–6s rapid hook cuts for first 45s -> 5–9s body cuts!)
 *   - 0.35s crossfades + 6 cinematic Ken Burns motions + Split-Screen Hook Title Card at ~0:40
 *   - Per-video style-lock metadata (imageSourceTier, styleGroup, trimCornerBleed)
 *
 * Usage:
 *   node convert_to_v2.mjs --project <story.json> --panels <panels.json> --out <v2_script.json>
 *                          [--target-cut-sec 7.5] [--hook-sec 40]
 */
import fs from "node:fs";
import path from "node:path";

function argVal(flag, fallback = "") {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

const projectPath = argVal("--project");
const panelsPath = argVal("--panels");
const outPath = argVal("--out");
const targetCutSec = Number(argVal("--target-cut-sec", "8.0"));
const hookAtSec = Number(argVal("--hook-sec", "40"));
const withHookCard = process.argv.includes("--with-hook-card");
const textModeArg = argVal("--text-mode", "");

if (!projectPath || !panelsPath || !outPath) {
  console.error("Usage: node convert_to_v2.mjs --project <story.json> --panels <panels.json> --out <v2_script.json>");
  process.exit(1);
}

const story = JSON.parse(fs.readFileSync(projectPath, "utf-8"));
const spec = JSON.parse(fs.readFileSync(panelsPath, "utf-8"));
const lang = spec.lang || story.lang || "vi";
const isJa = lang === "ja";
const panels = spec.panels || [];
if (!panels.length) throw new Error("panels.json needs a non-empty panels array.");

// Estimate spoken duration for accurate 5–10s cut pacing
function estimateBeatSec(text) {
  const clean = (text || "").trim();
  if (!clean) return 1.5;
  if (isJa) {
    // ~5.4 Japanese chars/sec + tiny pause
    return Math.max(1.8, clean.length / 5.4 + 0.35);
  }
  // ~4.1 Vietnamese words/sec + tiny pause
  const words = clean.split(/\s+/).filter(Boolean).length;
  return Math.max(1.8, words / 4.1 + 0.35);
}

function splitText(text, maxLen) {
  const clean = (text || "").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const out = [];
  const sents = isJa ? (clean.match(/[^。！？]+[。！？]?/g) || [clean]) : (clean.match(/[^.!?]+[.!?]?/g) || [clean]);
  let buf = "";
  for (const s of sents) {
    const p = s.trim();
    if (!p) continue;
    if (buf && buf.length + p.length + 1 > maxLen) {
      out.push(buf.trim());
      buf = p;
    } else {
      buf = isJa ? buf + p : buf ? `${buf} ${p}` : p;
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

// Parse each scene into concise visual-novel monologue boxes + clean speech ovals
// Spoken by ONE cohesive warm first-person storyteller (Ngọc Linh VN / ja-JP-NanamiNeural JP)
function parseScene(text) {
  const beats = [];
  const norm = isJa ? text : text.replace(/[“”]/g, '"');
  const re = isJa ? /(「[^」]+」)/g : /("[^"]+")/g;
  const parts = norm.split(re);

  for (const raw of parts) {
    const seg = (raw || "").trim();
    if (!seg) continue;
    const isQuote = isJa ? seg.startsWith("「") && seg.endsWith("」") : seg.startsWith('"') && seg.endsWith('"');
    if (isQuote) {
      const inner = seg.slice(1, -1).trim();
      for (const ch of splitText(inner, isJa ? 32 : 76)) {
        beats.push({ kind: "dialogue", speechText: ch, displayText: ch, voiceRole: "narrator", estSec: estimateBeatSec(ch) });
      }
    } else {
      for (const ch of splitText(seg, isJa ? 38 : 82)) {
        if (ch.length <= 2 && /^[と、。！？]$/.test(ch)) continue;
        beats.push({ kind: "monologue", speechText: ch, displayText: ch, voiceRole: "narrator", estSec: estimateBeatSec(ch) });
      }
    }
  }
  return beats;
}

const MOTIONS = ["zoom_in", "pan_right", "zoom_out", "zoom_in_left", "pan_left", "zoom_in_right"];
const SLOTS_JA = ["top_right", "top_left", "bot_right", "bot_left"];
const SLOTS_VI = ["top_left", "top_right", "bot_left", "bot_right"];

const cuts = [];
let hookInserted = false;
let elapsedEstSec = 0;
let totalBeatsEst = 0;
let lastPanelPath = "";
let lastMotion = "";

for (let sIdx = 0; sIdx < story.scenes.length; sIdx++) {
  const sc = story.scenes[sIdx];
  const sceneBeats = parseScene(sc.narration || "");
  if (!sceneBeats.length) continue;

  // Map this scene to its local slice of panels (supports 12 up to 120+ unique panels cleanly!)
  const startP = Math.floor((sIdx * panels.length) / story.scenes.length);
  const endP = Math.max(startP + 1, Math.floor(((sIdx + 1) * panels.length) / story.scenes.length));
  const scenePanelPool = panels.slice(startP, Math.min(panels.length, Math.max(endP, startP + 2)));

  let i = 0;
  let cutInScene = 0;
  while (i < sceneBeats.length) {
    const inHookZone = !hookInserted && elapsedEstSec < hookAtSec;
    // Opening 0:00-0:40: ultra-snappy 4-6s cuts (1 beat per cut, max 6s)
    // Body: viral 5-9.5s cuts (1 beat if >= 5s, else up to 2 beats totaling <= targetCutSec + 1.5s)
    const maxSecThisCut = inHookZone ? 5.8 : Math.max(6.5, targetCutSec + 1.4);
    const maxBeatsThisCut = inHookZone ? 1 : 2;

    const group = [sceneBeats[i]];
    let groupSec = sceneBeats[i].estSec;
    i++;

    while (i < sceneBeats.length && group.length < maxBeatsThisCut) {
      const nextB = sceneBeats[i];
      if (groupSec < 4.6 && groupSec + nextB.estSec <= maxSecThisCut) {
        group.push(nextB);
        groupSec += nextB.estSec;
        i++;
      } else {
        break;
      }
    }

    // Pick a panel from the scene's pool without repeating the immediately previous panel if possible
    let chosenPanel = scenePanelPool[cutInScene % scenePanelPool.length];
    if (chosenPanel.imagePath === lastPanelPath && scenePanelPool.length > 1) {
      chosenPanel = scenePanelPool[(cutInScene + 1) % scenePanelPool.length];
    }

    // Never repeat identical (panel + motion) consecutively
    let motion = MOTIONS[cuts.length % MOTIONS.length];
    if (chosenPanel.imagePath === lastPanelPath && motion === lastMotion) {
      motion = MOTIONS[(cuts.length + 1) % MOTIONS.length];
    }

    const slots = isJa ? SLOTS_JA : SLOTS_VI;
    cuts.push({
      id: `s${sIdx + 1}_c${cutInScene + 1}`,
      sceneIndex: sIdx,
      imagePath: chosenPanel.imagePath,
      motion,
      estDurationSec: Number(groupSec.toFixed(2)),
      beats: group.map((b, bi) => ({
        kind: b.kind,
        speechText: b.speechText,
        displayText: b.displayText,
        voiceRole: b.voiceRole,
        slot: slots[(cuts.length + bi) % slots.length],
      })),
    });

    lastPanelPath = chosenPanel.imagePath;
    lastMotion = motion;
    cutInScene++;
    elapsedEstSec += groupSec;
    totalBeatsEst += group.length;

    // Only insert Split-Screen Hook Title Card if explicitly requested via --with-hook-card
    if (withHookCard && !hookInserted && spec.hookCard && elapsedEstSec >= hookAtSec - 2) {
      cuts.push({
        id: "hook_title_card",
        type: "hook_card",
        durationSec: spec.hookCard.durationSec || 3.4,
        leftImg: spec.hookCard.leftImg,
        leftPos: spec.hookCard.leftPos || "50% 18%",
        rightImg: spec.hookCard.rightImg,
        rightPos: spec.hookCard.rightPos || "50% 18%",
        channelLabel: spec.hookCard.channelLabel || (isJa ? "スカッと恋まんが" : "MÀN THẦU MANGA"),
        titleLine1: spec.hookCard.titleLine1 || "",
        titleLine2: spec.hookCard.titleLine2 || "",
        beats: [],
      });
      elapsedEstSec += spec.hookCard.durationSec || 3.4;
      hookInserted = true;
    }
  }
}

const sourceTier = spec.imageSourceTier || "flow_nb21";
const trimCornerBleed = spec.trimCornerBleed !== undefined ? Boolean(spec.trimCornerBleed) : sourceTier.startsWith("flow_");
const avgCutSec = cuts.length ? (elapsedEstSec / cuts.length).toFixed(1) : "0";

const textMode = textModeArg || spec.textMode || (isJa ? "bubble" : "subtitle");
const outObj = {
  id: `${story.id}-v2`,
  lang,
  textMode,
  voiceMode: "single",
  narratorVoice: isJa ? "ja-JP-NanamiNeural" : "Ngọc Linh",
  imageSourceTier: sourceTier,
  styleGroup: spec.styleGroup || (sourceTier.startsWith("local") ? "local_animagine_xl4" : sourceTier === "flow_nb2lite" ? "flow_manhwa_soft" : "flow_anime_ln"),
  trimCornerBleed,
  channelName: spec.channelName || (isJa ? "スカッと恋まんが" : "Màn Thầu Manga"),
  title: story.title,
  cuts,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(outObj, null, 2), "utf-8");
console.log(`CONVERTED V2 SCRIPT: ${outObj.id} | lang=${lang} | textMode=${textMode} | hookCard=${withHookCard} | tier=${sourceTier} (${outObj.styleGroup}) | panels=${panels.length} | cuts=${cuts.length} (avg ~${avgCutSec}s/cut) | beats=${totalBeatsEst}`);
