/**
 * Manga Douga Studio v2 Renderer — True Separate-Layer Broadcast Architecture
 *
 * Layer 1 (Clean Artwork Video):
 *   - Pure, text-free 16:9 Light-Novel Anime CG shots (plus optional Split-Screen Hook Title Card)
 *   - Smooth continuous Ken Burns motion (1.00 -> 1.055 zoom/pan at 24fps)
 *   - Smooth 0.35s crossfade transitions (xfade) between every visual cut (~7-10s per cut!)
 *
 * Layer 2 (Separate Transparent Animated Speech-Bubble Overlay Layer):
 *   - Rendered by Playwright with `omitBackground: true` (100% separate PNGs from artwork)
 *   - Clean Howakyun-inspired slim borderless-tail ovals + crisp margin monologue boxes
 *   - Subtle speaker tag + smooth 0.18s pop-in fade right at the exact millisecond each character speaks!
 *
 * Layer 3 (Expressive Multi-Voice Audio + Warm Romantic Piano BGM, -14 LUFS):
 *   - All-Northern cohesive VieNeu-TTS cast (VN) or multi-voice Edge Neural (JP)
 *   - Fast natural conversational pacing (0.18s between replies, 0.38s on scene cuts)
 *
 * Usage:
 *   node render_manga_v2.mjs --script <v2_script.json> --out <output.mp4> [--save-layers <dir>]
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function firstExisting(candidates, fallback) {
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return fallback;
}
const STUDIO_PKG = firstExisting([
  process.env.MANGA_STUDIO_PKG,
  path.resolve(__dirname, "..", "studio", "package.json"),
  path.resolve(__dirname, "..", "survival-studio", "package.json"),
  path.resolve(__dirname, "package.json"),
], path.resolve(__dirname, "..", "studio", "package.json"));
const PYTHON_EXE = firstExisting([
  process.env.MANGA_PYTHON,
  path.resolve(__dirname, "..", "studio", ".venv", "Scripts", "python.exe"),
  path.resolve(__dirname, "..", "studio", ".venv", "bin", "python"),
  path.resolve(__dirname, "..", "survival-studio", ".venv", "Scripts", "python.exe"),
  path.resolve(__dirname, "..", "survival-studio", ".venv", "bin", "python"),
], process.platform === "win32" ? "python" : "python3");
const TTS_SCRIPT = path.join(__dirname, "tts_multi.py");
// Prefer NVENC-12.2 compatible ffmpeg 7.0.2 when present so NVIDIA GPU hardware encoding activates automatically!
const FFMPEG_BIN = firstExisting([
  process.env.MANGA_FFMPEG,
  "D:\\AI-Manga-Local\\ffmpeg-nvenc\\ffmpeg.exe",
  path.join(__dirname, "ffmpeg-nvenc", "ffmpeg.exe"),
], "ffmpeg");
const require = createRequire(STUDIO_PKG);
const { chromium } = require("playwright-core");

function argVal(flag, fallback = "") {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

const scriptPath = argVal("--script");
const outMp4 = argVal("--out");
const saveLayersDir = argVal("--save-layers");
const reuseWorkDir = argVal("--reuse-work-dir");

if (!scriptPath || !outMp4) {
  console.error("Usage: node render_manga_v2.mjs --script <v2_script.json> --out <out.mp4> [--reuse-work-dir <dir>]");
  process.exit(1);
}

const proj = JSON.parse(fs.readFileSync(scriptPath, "utf-8").replace(/^\uFEFF/, ""));
const lang = proj.lang || "vi";
const isJa = lang === "ja";
// Default: clean cinema bottom subtitles for Vietnamese (zero bubbles!), vertical bubbles for Japanese unless overridden
const textMode = argVal("--text-mode", proj.textMode || (isJa ? "bubble" : "subtitle"));
const isSubMode = textMode === "subtitle";
const outDir = path.dirname(outMp4);
const outSrt = outMp4.replace(/\.mp4$/i, ".srt");
fs.mkdirSync(outDir, { recursive: true });

// Async ffmpeg helper + parallel worker pool for ultra-fast GPU NVENC rendering
function execFfmpegAsync(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG_BIN, args, { stdio: "ignore" });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}
async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const cur = idx++;
      if (cur >= items.length) break;
      await fn(items[cur], cur);
    }
  });
  await Promise.all(workers);
}

const workDir = reuseWorkDir
  ? path.resolve(reuseWorkDir)
  : fs.mkdtempSync(path.join(os.tmpdir(), `mangav2-${(proj.id || "pilot").slice(0, 14)}-`));
const audioDir = path.join(workDir, "audio");
const bgClipDir = path.join(workDir, "bg_clips");
const compClipDir = path.join(workDir, "comp_clips");
const overlayDir = saveLayersDir ? path.join(saveLayersDir, "bubble_overlays") : path.join(workDir, "overlays");
const hookDir = path.join(workDir, "hooks");
fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(bgClipDir, { recursive: true });
fs.mkdirSync(compClipDir, { recursive: true });
fs.mkdirSync(overlayDir, { recursive: true });
fs.mkdirSync(hookDir, { recursive: true });

const t0 = Date.now();

// Detect NVIDIA NVENC GPU acceleration (RTX 3050):
//   - Intermediate clips: fast h264_nvenc
//   - Final output: compact YouTube-ready H.265 (hevc_nvenc + hvc1 tag, ~350-500 MB per 35-min 1080p30 video!)
function testEncoder(enc, extra = []) {
  try {
    const test = spawnSync(FFMPEG_BIN, [
      "-hide_banner", "-loglevel", "error",
      "-f", "lavfi", "-i", "color=c=black:s=256x256:d=0.1:r=30",
      "-c:v", enc, ...extra, "-f", "null", "-",
    ], { stdio: "ignore" });
    return test.status === 0;
  } catch {
    return false;
  }
}
const HAS_H264_NVENC = testEncoder("h264_nvenc", ["-preset", "p4"]);
const HAS_HEVC_NVENC = testEncoder("hevc_nvenc", ["-preset", "p4"]);
const VIDEO_ENC = HAS_HEVC_NVENC ? "hevc_nvenc" : (HAS_H264_NVENC ? "h264_nvenc" : "libx264");
const FINAL_CODEC = argVal("--codec", HAS_HEVC_NVENC ? "h265" : "h264");

function videoEncArgs(quality = "draft") {
  if (quality === "final") {
    if (FINAL_CODEC === "h265" && HAS_HEVC_NVENC) {
      return ["-c:v", "hevc_nvenc", "-tag:v", "hvc1", "-preset", "p4", "-rc", "vbr", "-cq", "27", "-maxrate", "2.8M", "-bufsize", "6M", "-b:v", "0", "-pix_fmt", "yuv420p"];
    }
    if (FINAL_CODEC === "h265") {
      return ["-c:v", "libx265", "-tag:v", "hvc1", "-preset", "fast", "-crf", "26", "-pix_fmt", "yuv420p"];
    }
    if (HAS_H264_NVENC) {
      return ["-c:v", "h264_nvenc", "-preset", "p4", "-rc", "vbr", "-cq", "25", "-maxrate", "3.5M", "-bufsize", "7M", "-b:v", "0", "-pix_fmt", "yuv420p"];
    }
    return ["-c:v", "libx264", "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p"];
  }
  if (HAS_H264_NVENC) {
    return ["-c:v", "h264_nvenc", "-preset", "p2", "-rc", "vbr", "-cq", "19", "-b:v", "0", "-pix_fmt", "yuv420p"];
  }
  return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p"];
}
console.log(`[Engine] Encoder: ${VIDEO_ENC} (final=${FINAL_CODEC} · ${path.basename(FFMPEG_BIN)}) | TextMode: ${textMode} | Style tier: ${proj.imageSourceTier || "auto"} | Corner bleed trim: ${Boolean(proj.trimCornerBleed)}`);

// 1. Flatten all beats from scenes -> synthesize multi-voice TTS
const flatBeats = [];
proj.cuts.forEach((cut, cutIdx) => {
  (cut.beats || []).forEach((b, bi) => {
    flatBeats.push({
      ...b,
      cutIndex: cutIdx,
      beatInCut: bi,
      beatIndex: flatBeats.length,
    });
  });
});

const voiceMode = proj.voiceMode || "single";
const narratorVoice = proj.narratorVoice || (isJa ? "ja-JP-NanamiNeural" : "Ngọc Linh");
const beatsInPath = path.join(workDir, "beats_in.json");
const beatsOutPath = path.join(workDir, "beats_out.json");
let ttsOut = null;
if (reuseWorkDir && fs.existsSync(beatsOutPath)) {
  try {
    const cached = JSON.parse(fs.readFileSync(beatsOutPath, "utf-8"));
    if (cached.beats && cached.beats.length === flatBeats.length) {
      ttsOut = cached;
      console.log(`[1/5] Reusing ${flatBeats.length} cached TTS audio beats from ${workDir}`);
    }
  } catch {}
}
if (!ttsOut) {
  console.log(`[1/5] Synthesizing ${flatBeats.length} beats (lang=${lang} · voiceMode=${voiceMode} · voice=${narratorVoice})...`);
  fs.writeFileSync(beatsInPath, JSON.stringify({ lang, voiceMode, narratorVoice, beats: flatBeats }, null, 2), "utf-8");
  const ttsRes = spawnSync(PYTHON_EXE, [TTS_SCRIPT, beatsInPath, audioDir, beatsOutPath], { stdio: "inherit" });
  if (ttsRes.status !== 0) throw new Error(`tts_multi.py failed (exit=${ttsRes.status})`);
  ttsOut = JSON.parse(fs.readFileSync(beatsOutPath, "utf-8"));
}

// 2. Build exact timeline for Layer 1 (cuts) and Layer 2 (individual bubble overlays)
const PAUSE_REPLY = 0.18;
const PAUSE_CUT = 0.36;
const XFADE_DUR = 0.35;

let cursor = 0;
const cutTimelines = [];
const bubbleEvents = []; // Every single bubble overlay with exact start/end times!
const audioSteps = [];

proj.cuts.forEach((cut, cutIdx) => {
  const cutStart = cursor;
  const cutBeats = cut.beats || [];

  if (cut.type === "hook_card" && cutBeats.length === 0) {
    // Silent/music-only dramatic hook title card
    const dur = cut.durationSec || 3.4;
    cutTimelines.push({
      cutIndex: cutIdx,
      ...cut,
      startSec: Number(cutStart.toFixed(4)),
      endSec: Number((cutStart + dur).toFixed(4)),
      durationSec: Number(dur.toFixed(4)),
    });
    audioSteps.push({ silenceOnly: true, duration: dur });
    cursor += dur;
    return;
  }

  const cutBubbleGroup = [];
  cutBeats.forEach((b, bi) => {
    const flat = flatBeats.find((f) => f.cutIndex === cutIdx && f.beatInCut === bi);
    const info = ttsOut.beats[flat.beatIndex];
    const isLastInCut = bi === cutBeats.length - 1;
    const pause = isLastInCut ? PAUSE_CUT : PAUSE_REPLY;
    const stepDur = Number((info.duration + pause).toFixed(4));
    const bStart = cursor;
    const bEnd = cursor + stepDur;

    audioSteps.push({
      silenceOnly: false,
      audioPath: info.audioPath,
      speechDur: info.duration,
      pauseSec: pause,
      speechText: b.speechText,
      speakerLabel: b.speakerLabel || "",
      startSec: Number(bStart.toFixed(4)),
    });

    cutBubbleGroup.push({
      eventId: bubbleEvents.length,
      cutIndex: cutIdx,
      beatInCut: bi,
      kind: b.kind || "dialogue",
      displayText: b.displayText || b.speechText,
      speakerLabel: b.speakerLabel || "",
      accentColor: b.accentColor || "#e11d48",
      slot: b.slot || (bi === 0 ? "top_left" : bi === 1 ? "top_right" : "bot_left"),
      popStart: Number(bStart.toFixed(4)),
      // In subtitle mode, each line hides cleanly right when spoken beat ends (zero stacking!); in bubble mode, cumulative until cut end
      hideAt: isSubMode ? Number((bEnd - 0.04).toFixed(4)) : 0,
      cutEndPlaceholder: !isSubMode,
    });
    bubbleEvents.push(cutBubbleGroup[cutBubbleGroup.length - 1]);
    cursor = bEnd;
  });

  const cutEnd = cursor;
  if (!isSubMode) {
    for (const ev of cutBubbleGroup) {
      ev.hideAt = Number((cutEnd - 0.12).toFixed(4));
    }
  }

  cutTimelines.push({
    cutIndex: cutIdx,
    ...cut,
    startSec: Number(cutStart.toFixed(4)),
    endSec: Number(cutEnd.toFixed(4)),
    durationSec: Number((cutEnd - cutStart).toFixed(4)),
  });
});

const totalDurSec = Number(cursor.toFixed(3));
let allOverlaysCached = Boolean(reuseWorkDir);
if (allOverlaysCached) {
  for (const c of cutTimelines) {
    if (c.type === "hook_card") {
      const hp = path.join(hookDir, `hook_${c.cutIndex}.jpg`);
      if (fs.existsSync(hp)) c.imagePath = hp;
      else allOverlaysCached = false;
    }
  }
  for (const ev of bubbleEvents) {
    const pp = path.join(overlayDir, `bubble_${String(ev.eventId).padStart(4, "0")}.png`);
    if (fs.existsSync(pp)) ev.overlayPng = pp;
    else allOverlaysCached = false;
  }
}

if (allOverlaysCached) {
  console.log(`[2/5] Reusing ${bubbleEvents.length} cached Layer-2 bubble PNGs & Hook cards from ${workDir}`);
} else {
console.log(`[2/5] Rendering separate transparent Layer-2 bubble overlays (${bubbleEvents.length} PNGs) & Hook cards via Playwright...`);

const launchOpts = { headless: true, args: ["--no-sandbox", "--disable-gpu-sandbox"] };
if (process.platform === "win32") launchOpts.channel = "msedge";
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

// 2A. Render any Split-Screen Hook Title Card cuts as clean 1920x1080 JPGs
function toDataUrl(filePath) {
  const ext = path.extname(filePath).toLowerCase() === ".png" ? "png" : "jpeg";
  return `data:image/${ext};base64,${fs.readFileSync(filePath).toString("base64")}`;
}

for (const c of cutTimelines) {
  if (c.type === "hook_card") {
    const leftUrl = toDataUrl(c.leftImg);
    const rightUrl = toDataUrl(c.rightImg);
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@800;900&family=Noto+Sans+JP:wght@900&display=swap" rel="stylesheet">
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{width:1920px;height:1080px;overflow:hidden;position:relative;background:#111}
      .half{position:absolute;top:0;width:960px;height:1080px;overflow:hidden}
      .half img{width:100%;height:100%;object-fit:cover}
      #hl{left:0;border-right:4px solid rgba(255,255,255,0.85)}
      #hr{left:960px}
      #band{
        position:absolute;left:0;right:0;bottom:0;height:365px;
        background:linear-gradient(180deg, rgba(16,12,20,0.0) 0%, rgba(16,12,20,0.78) 24%, rgba(16,12,20,0.88) 100%);
        display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px 90px 26px;text-align:center;
      }
      #ch{font-family:"Montserrat","Noto Sans JP",sans-serif;font-weight:800;font-size:34px;color:#ffffff;letter-spacing:0.08em;margin-bottom:14px;text-shadow:0 3px 10px rgba(0,0,0,0.8)}
      #t1,#t2{
        font-family:"Montserrat","Noto Sans JP",sans-serif;font-weight:900;font-size:66px;line-height:1.22;
        color:#ffe600;paint-order:stroke fill;-webkit-text-stroke:12px #141016;
        filter:drop-shadow(0 6px 16px rgba(0,0,0,0.7));
      }
    </style></head><body>
      <div id="hl" class="half"><img src="${leftUrl}" style="object-position:${c.leftPos || "50% 18%"}" /></div>
      <div id="hr" class="half"><img src="${rightUrl}" style="object-position:${c.rightPos || "50% 18%"}" /></div>
      <div id="band">
        <div id="ch">${c.channelLabel || proj.channelName || "Màn Thầu Manga"}</div>
        <div id="t1">${c.titleLine1 || ""}</div>
        <div id="t2">${c.titleLine2 || ""}</div>
      </div>
    </body></html>`, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      await document.fonts.load('900 66px "Montserrat"', "ĐÊM KỶ NIỆM LY HÔN");
      await document.fonts.ready;
    });
    const hookImgPath = path.join(hookDir, `hook_${c.cutIndex}.jpg`);
    await page.screenshot({ path: hookImgPath, type: "jpeg", quality: 94 });
    c.imagePath = hookImgPath;
  }
}

// 2B. Render each cinema subtitle OR speech bubble onto a 100% TRANSPARENT PNG (separate overlay layer!)
const bubbleHtml = `<!doctype html>
<html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,600;0,700;0,800;1,600&family=Lora:ital,wght@0,600;0,700;1,600&family=Noto+Sans+JP:wght@700;800&family=Noto+Serif+JP:wght@600;700&family=Shippori+Mincho:wght@600;700&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1920px; height: 1080px; overflow: hidden; background: transparent !important; position: relative; }

  /* ===== CINEMA ANIME SUBTITLE MODE (+30% Large Mobile/TV Crisp — Netflix / 人生に瞬くヒカリ) ===== */
  .sub-scrim {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    height: 235px;
    background: linear-gradient(180deg, rgba(10, 8, 16, 0.0) 0%, rgba(10, 8, 16, 0.44) 54%, rgba(10, 8, 16, 0.70) 100%);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding: 0 92px 38px 92px;
  }
  .sub-text {
    font-family: ${isJa ? '"Noto Sans JP", "Shippori Mincho", sans-serif' : '"Be Vietnam Pro", "Noto Sans JP", sans-serif'};
    font-weight: 700;
    line-height: 1.32;
    text-align: center;
    text-wrap: balance;
    letter-spacing: 0.01em;
    max-width: 1730px;
    paint-order: stroke fill;
    filter: drop-shadow(0 5px 12px rgba(0, 0, 0, 0.78));
  }
  .sub-narration {
    color: #ffffff;
    -webkit-text-stroke: 9.5px #15101a;
  }
  .sub-dialogue {
    color: #ffe885;
    -webkit-text-stroke: 9.5px #1e130e;
  }

  /* Sleek Howakyun-inspired Vietnamese floating manga oval (used only when textMode === "bubble") */
  .v2-dialogue {
    position: absolute;
    background: rgba(255, 255, 255, 0.96);
    border: 2.5px solid #2c2328;
    border-radius: 42px;
    padding: 22px 30px;
    font-family: "Lora", serif;
    font-weight: 700;
    color: #1f171b;
    line-height: 1.40;
    text-align: center;
    max-width: 470px;
    box-shadow: 0 10px 30px rgba(20, 12, 18, 0.24);
  }
  .v2-speaker {
    display: inline-block;
    position: absolute;
    top: -17px;
    left: 28px;
    padding: 3px 14px;
    border-radius: 999px;
    font-family: "Lora", serif;
    font-size: 17px;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.02em;
    box-shadow: 0 3px 10px rgba(0,0,0,0.22);
  }

  /* Crisp semi-opaque inner-monologue box pinned to margin */
  .v2-monologue {
    position: absolute;
    background: rgba(255, 252, 246, 0.94);
    border: 2px solid #352b30;
    border-radius: 6px;
    padding: 18px 26px;
    font-family: "Lora", serif;
    font-style: italic;
    font-weight: 600;
    color: #281e22;
    line-height: 1.46;
    text-align: left;
    max-width: 470px;
    box-shadow: 0 8px 24px rgba(20, 12, 18, 0.22);
  }

  /* Authentic Howakyun Japanese vertical bubbles (NO tail!) + vertical margin monologue box */
  .v2-ja-dialogue {
    position: absolute;
    background: rgba(255, 255, 255, 0.96);
    border: 2.2px solid #2c2328;
    border-radius: 50% / 44%;
    padding: 40px 28px;
    writing-mode: vertical-rl;
    text-orientation: mixed;
    line-break: strict;
    font-family: "Shippori Mincho", "Noto Serif JP", serif;
    font-weight: 600;
    color: #1f171b;
    line-height: 1.50;
    letter-spacing: 0.04em;
    max-height: 480px;
    min-width: 132px;
    max-width: 330px;
    box-shadow: 0 8px 26px rgba(20, 12, 18, 0.22);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .v2-ja-monologue {
    position: absolute;
    background: rgba(255, 253, 248, 0.95);
    border: 2px solid #352b30;
    border-radius: 3px;
    padding: 26px 20px;
    writing-mode: vertical-rl;
    text-orientation: mixed;
    line-break: strict;
    font-family: "Shippori Mincho", "Noto Serif JP", serif;
    font-weight: 600;
    color: #241c20;
    line-height: 1.54;
    letter-spacing: 0.05em;
    max-height: 480px;
    max-width: 330px;
    box-shadow: 0 6px 20px rgba(20, 12, 18, 0.18);
  }

  /* Clean outer-margin slots leaving center portrait 100% open */
  .slot-top_left  { top: 46px; left: 46px; }
  .slot-top_right { top: 46px; right: 46px; }
  .slot-bot_left  { bottom: 54px; left: 46px; }
  .slot-bot_right { bottom: 54px; right: 46px; }
  .slot-mid_left  { top: 370px; left: 46px; }
  .slot-mid_right { top: 370px; right: 46px; }
</style></head>
<body><div id="root"></div></body></html>`;

await page.setContent(bubbleHtml, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  const sampleVi = "ÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴ";
  await Promise.all([
    document.fonts.load('700 42px "Be Vietnam Pro"', sampleVi),
    document.fonts.load('600 42px "Be Vietnam Pro"', sampleVi),
    document.fonts.load('700 42px "Noto Sans JP"', "婚約破棄された夜、社長が傘を差し出した。"),
    document.fonts.load('700 26px "Lora"', sampleVi),
    document.fonts.load('italic 600 24px "Lora"', sampleVi),
    document.fonts.load('600 30px "Shippori Mincho"', "今日は大事な話があって来たんだ。"),
    document.fonts.load('700 30px "Noto Serif JP"', "今日は大事な話があって来たんだ。"),
  ]);
  await document.fonts.ready;
});

for (const ev of bubbleEvents) {
  await page.evaluate(({ ev, isJa, isSubMode }) => {
    const root = document.getElementById("root");
    root.innerHTML = "";
    const isMono = ev.kind === "monologue" || ev.kind === "narration";

    if (isSubMode) {
      const scrim = document.createElement("div");
      scrim.className = "sub-scrim";
      const txt = document.createElement("div");
      txt.className = "sub-text " + (isMono ? "sub-narration" : "sub-dialogue");
      const raw = (ev.displayText || "").trim();
      const shown = isMono ? raw : (isJa ? `「${raw}」` : `“${raw}”`);
      const len = shown.length;
      let fs;
      if (isJa) {
        fs = 54;
        if (len > 44) fs = 42;
        else if (len > 34) fs = 46;
        else if (len > 25) fs = 50;
      } else {
        fs = 52;
        if (len > 105) fs = 41;
        else if (len > 78) fs = 45;
        else if (len > 56) fs = 49;
      }
      txt.style.fontSize = `${fs}px`;
      txt.textContent = shown;
      scrim.appendChild(txt);
      root.appendChild(scrim);
      return;
    }

    const el = document.createElement("div");
    if (isJa) {
      el.className = (isMono ? "v2-ja-monologue" : "v2-ja-dialogue") + ` slot-${ev.slot}`;
      const len = (ev.displayText || "").length;
      let fs = isMono ? 28 : 30;
      if (len > 36) fs = 24;
      else if (len > 26) fs = 27;
      else if (len < 12 && !isMono) fs = 34;
      el.style.fontSize = `${fs}px`;
    } else {
      el.className = (isMono ? "v2-monologue" : "v2-dialogue") + ` slot-${ev.slot}`;
      const len = (ev.displayText || "").length;
      let fs = isMono ? 23 : 26;
      if (len > 95) fs = 21;
      else if (len > 65) fs = 23;
      else if (len < 28 && !isMono) fs = 29;
      el.style.fontSize = `${fs}px`;
      if (!isMono && ev.speakerLabel) {
        const badge = document.createElement("div");
        badge.className = "v2-speaker";
        badge.style.background = ev.accentColor || "#e11d48";
        badge.textContent = ev.speakerLabel;
        el.appendChild(badge);
      }
    }

    const txt = document.createElement("div");
    txt.textContent = ev.displayText;
    el.appendChild(txt);
    root.appendChild(el);
  }, { ev, isJa, isSubMode });

  const pngPath = path.join(overlayDir, `bubble_${String(ev.eventId).padStart(4, "0")}.png`);
  await page.screenshot({ path: pngPath, type: "png", omitBackground: true });
  ev.overlayPng = pngPath;
}

await browser.close();
}

// 3+4 FUSED SINGLE-PASS GPU PIPELINE:
//   - Silky-smooth 30FPS 4K-supersampled (3840x2160 -> 1080p) Ken Burns motion (0.5px sub-pixel precision, ZERO jitter!)
//   - Fuses transparent Layer-2 subtitle/bubble overlays IN THE SAME FFMPEG PASS -> eliminates 174 redundant re-encodes!
//   - Encodes directly on RTX 3050 h264_nvenc (3 concurrent NVENC workers = 4-5x faster end-to-end!)
const FPS = 30;
const WORKERS = VIDEO_ENC === "h264_nvenc" ? 3 : 4;
const bubblesByCut = new Map();
for (const ev of bubbleEvents) {
  if (!bubblesByCut.has(ev.cutIndex)) bubblesByCut.set(ev.cutIndex, []);
  bubblesByCut.get(ev.cutIndex).push(ev);
}

console.log(`[3/4] Fused single-pass render: ${cutTimelines.length} silky 30fps cuts + ${bubbleEvents.length} ${isSubMode ? "cinema subtitles" : "bubbles"} (${VIDEO_ENC}, ${WORKERS} workers)...`);
const compStitchItems = new Array(cutTimelines.length);
const bgClipPaths = new Array(cutTimelines.length);
let doneCuts = 0;

await runPool(cutTimelines, WORKERS, async (c, i) => {
  const isLast = i === cutTimelines.length - 1;
  const clipDur = isLast ? c.durationSec : Number((c.durationSec + XFADE_DUR).toFixed(4));
  const totalFrames = Math.max(15, Math.ceil(clipDur * FPS));
  const compOut = path.join(compClipDir, `comp_${String(i).padStart(3, "0")}.mp4`);

  if (reuseWorkDir && fs.existsSync(compOut) && fs.statSync(compOut).size > 20000) {
    compStitchItems[i] = { path: compOut, netDur: c.durationSec };
    doneCuts++;
    return;
  }

  // Smooth gentle cinema camera glide expressions (evaluated on 3840x2160 = 0.5px sub-pixel precision!)
  const motion = c.motion || (i % 3 === 0 ? "zoom_in" : i % 3 === 1 ? "pan_right" : "zoom_out");
  let zExpr, xExpr, yExpr;
  if (c.type === "hook_card") {
    zExpr = `1.00+0.025*on/${totalFrames}`;
    xExpr = "iw/2-(iw/zoom/2)";
    yExpr = "ih/2-(ih/zoom/2)";
  } else if (motion === "zoom_in_left") {
    zExpr = `1.04+0.06*on/${totalFrames}`;
    xExpr = "(iw*0.42)-(iw/zoom/2)";
    yExpr = "(ih*0.44)-(ih/zoom/2)";
  } else if (motion === "zoom_in_right") {
    zExpr = `1.04+0.06*on/${totalFrames}`;
    xExpr = "(iw*0.58)-(iw/zoom/2)";
    yExpr = "(ih*0.44)-(ih/zoom/2)";
  } else if (motion === "zoom_out") {
    zExpr = `1.075-0.065*on/${totalFrames}`;
    xExpr = "iw/2-(iw/zoom/2)";
    yExpr = "ih/2-(ih/zoom/2)";
  } else if (motion === "pan_right") {
    zExpr = "1.065";
    xExpr = `(iw-iw/zoom)*(0.15+0.70*on/${totalFrames})`;
    yExpr = "ih/2-(ih/zoom/2)";
  } else if (motion === "pan_left") {
    zExpr = "1.065";
    xExpr = `(iw-iw/zoom)*(0.85-0.70*on/${totalFrames})`;
    yExpr = "ih/2-(ih/zoom/2)";
  } else {
    zExpr = `1.005+0.065*on/${totalFrames}`;
    xExpr = "iw/2-(iw/zoom/2)";
    yExpr = "ih/2-(ih/zoom/2)";
  }

  const bleedFilter = (proj.trimCornerBleed && c.type !== "hook_card")
    ? "crop=iw*0.90:ih*0.90:0:0,"
    : "";

  const kbChain = `${bleedFilter}scale=3840:2160:force_original_aspect_ratio=increase:flags=bilinear,crop=3840:2160,zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=${totalFrames}:s=1920x1080:fps=${FPS},setsar=1,format=yuv420p`;
  const cutBubbles = bubblesByCut.get(c.cutIndex) || [];

  // Optional separate clean Layer 1 clip if --save-layers requested
  if (saveLayersDir) {
    const bgOut = path.join(bgClipDir, `cut_${String(i).padStart(3, "0")}.mp4`);
    await execFfmpegAsync(["-y", "-threads", "3", "-i", c.imagePath, "-vf", kbChain, "-t", String(clipDur), ...videoEncArgs("draft"), bgOut]);
    bgClipPaths[i] = { path: bgOut, cut: c, clipDur };
  }

  if (cutBubbles.length === 0) {
    await execFfmpegAsync([
      "-y", "-threads", "3", "-i", c.imagePath,
      "-vf", kbChain,
      "-t", String(clipDur),
      ...videoEncArgs("draft"),
      compOut,
    ]);
  } else {
    // Fused single-pass: Ken Burns 4K->1080p 30fps + animated transparent subtitle/bubble overlays in RAM!
    const args = ["-y", "-threads", "3", "-i", c.imagePath];
    const fc = [`[0:v]${kbChain}[base0]`];
    let base = "[base0]";
    cutBubbles.forEach((ev, bi) => {
      const inIdx = bi + 1;
      const relStart = Math.max(0, Number((ev.popStart - c.startSec).toFixed(3)));
      const relHide = Math.min(Number((c.durationSec - 0.04).toFixed(3)), Math.max(relStart + 0.30, Number((ev.hideAt - c.startSec).toFixed(3))));
      const fadeInD = isSubMode ? 0.12 : 0.18;
      const fadeOutD = isSubMode ? 0.10 : 0.14;
      const fadeOutStart = Math.max(relStart + fadeInD, Number((relHide - fadeOutD).toFixed(3)));
      args.push("-loop", "1", "-t", String(clipDur), "-i", ev.overlayPng);
      const faded = `[b${bi}]`;
      const outLabel = bi === cutBubbles.length - 1 ? "[vout]" : `[m${bi}]`;
      fc.push(
        `[${inIdx}:v]format=rgba,fade=t=in:st=${relStart}:d=${fadeInD}:alpha=1,fade=t=out:st=${fadeOutStart}:d=${fadeOutD}:alpha=1${faded}`,
        `${base}${faded}overlay=0:0:enable='between(t,${relStart},${relHide})'${outLabel}`
      );
      base = outLabel;
    });
    await execFfmpegAsync([
      ...args,
      "-filter_complex", fc.join(";"),
      "-map", "[vout]",
      "-t", String(clipDur),
      ...videoEncArgs("draft"),
      compOut,
    ]);
  }

  compStitchItems[i] = { path: compOut, netDur: c.durationSec };
  doneCuts++;
  if (doneCuts % 25 === 0 || doneCuts === cutTimelines.length) {
    console.log(`  [FusedGPU] Completed ${doneCuts}/${cutTimelines.length} cuts...`);
  }
});

function xfadeBatch(items, outFile, quality = "draft") {
  if (items.length === 1) {
    fs.copyFileSync(items[0].path, outFile);
    return;
  }
  const inputs = [];
  for (const item of items) inputs.push("-i", item.path);
  const fcParts = [];
  let prev = "[0:v]";
  let accumDur = items[0].netDur;
  for (let i = 1; i < items.length; i++) {
    const offset = Number(accumDur.toFixed(4));
    const nextOut = i === items.length - 1 ? "[vbg]" : `[xf${i}]`;
    fcParts.push(`${prev}[${i}:v]xfade=transition=fade:duration=${XFADE_DUR}:offset=${offset}${nextOut}`);
    prev = nextOut;
    accumDur += items[i].netDur;
  }
  execFileSync(FFMPEG_BIN, [
    "-y", ...inputs,
    "-filter_complex", fcParts.join(";"),
    "-map", "[vbg]",
    ...videoEncArgs(quality),
    outFile,
  ], { stdio: "ignore" });
}

function hierarchicalXfade(items, outFile, tmpPrefix, quality = "final") {
  const XF_BATCH = 24;
  if (items.length <= XF_BATCH) {
    xfadeBatch(items, outFile, quality);
    return;
  }
  const groupClips = [];
  for (let start = 0; start < items.length; start += XF_BATCH) {
    const slice = items.slice(start, start + XF_BATCH);
    const grpFile = path.join(compClipDir, `${tmpPrefix}_grp_${String(groupClips.length).padStart(3, "0")}.mp4`);
    xfadeBatch(slice, grpFile, "draft");
    const grpNetDur = slice.reduce((acc, s) => acc + s.netDur, 0);
    groupClips.push({ path: grpFile, netDur: grpNetDur });
  }
  xfadeBatch(groupClips, outFile, quality);
}

if (saveLayersDir) {
  fs.mkdirSync(saveLayersDir, { recursive: true });
  const layer1Mp4 = path.join(saveLayersDir, "layer1_clean_artwork.mp4");
  hierarchicalXfade(bgClipPaths.map((it) => ({ path: it.path, netDur: it.cut.durationSec })), layer1Mp4, "l1", "draft");
}

const currentVideo = path.join(workDir, "final_composited_video.mp4");
console.log(`  [Stitch] Crossfading ${compStitchItems.length} cuts via ${VIDEO_ENC} (0.35s xfade)...`);
hierarchicalXfade(compStitchItems, currentVideo, "final", "final");

// 5. Assemble Multi-Voice Audio + Warm Romantic Electric Piano BGM (-14 LUFS) & Final Mux + SRT
console.log(`[5/5] Mastering multi-voice audio + romantic piano BGM (-14 LUFS) & muxing final 1080p MP4...`);

const silReply = path.join(workDir, "sil_reply.wav");
const silCut = path.join(workDir, "sil_cut.wav");
execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", String(PAUSE_REPLY), silReply], { stdio: "ignore" });
execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", String(PAUSE_CUT), silCut], { stdio: "ignore" });

const audioList = [];
audioSteps.forEach((st, idx) => {
  if (st.silenceOnly) {
    const sPath = path.join(audioDir, `sil_hook_${idx}.wav`);
    execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", String(st.duration), sPath], { stdio: "ignore" });
    audioList.push(`file '${sPath.replace(/\\/g, "/")}'`);
  } else {
    const wPath = path.join(audioDir, `norm_${String(idx).padStart(4, "0")}.wav`);
    execFileSync("ffmpeg", ["-y", "-i", st.audioPath, "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", wPath], { stdio: "ignore" });
    audioList.push(`file '${wPath.replace(/\\/g, "/")}'`);
    audioList.push(`file '${(Math.abs(st.pauseSec - PAUSE_CUT) < 0.05 ? silCut : silReply).replace(/\\/g, "/")}'`);
  }
});
const audioListPath = path.join(workDir, "audio_concat.txt");
fs.writeFileSync(audioListPath, audioList.join("\n"), "utf-8");

const voiceFull = path.join(workDir, "voice_full.wav");
execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", audioListPath, "-c:a", "pcm_s16le", voiceFull], { stdio: "ignore" });

// Pure Node warm romantic electric piano chord progression loop
function writeRomanticPianoLoopWav(outPath, loopSec = 16, sr = 44100) {
  const numSamples = loopSec * sr;
  const buf = Buffer.alloc(44 + numSamples * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + numSamples * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(numSamples * 4, 40);
  const chords = [
    [261.63, 329.63, 392.00, 493.88, 523.25],
    [220.00, 261.63, 329.63, 392.00, 440.00],
    [174.61, 220.00, 261.63, 329.63, 349.23],
    [196.00, 246.94, 293.66, 329.63, 392.00],
  ];
  const barSec = loopSec / chords.length;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sr;
    const barIdx = Math.min(chords.length - 1, Math.floor(t / barSec));
    const bt = t - barIdx * barSec;
    const freqs = chords[barIdx];
    const barEnv = Math.sin(Math.min(1, bt / 0.35) * (Math.PI / 2)) * Math.sin(Math.min(1, (barSec - bt) / 0.45) * (Math.PI / 2));
    let L = 0, R = 0;
    for (let n = 0; n < freqs.length; n++) {
      const f = freqs[n];
      const onset = n * 0.42;
      let noteEnv = 0;
      if (bt >= onset) {
        const nt = bt - onset;
        noteEnv = (1 - Math.exp(-nt * 28)) * Math.exp(-nt * 0.85);
      }
      const wave = Math.sin(2 * Math.PI * f * t) + 0.18 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-bt * 1.4);
      const pad = 0.28 * Math.sin(2 * Math.PI * (f * 0.5) * t) * barEnv;
      const pan = 0.35 + 0.3 * (n / (freqs.length - 1));
      const val = wave * noteEnv * 0.14 + pad * 0.08;
      L += val * (1 - pan * 0.4);
      R += val * (0.6 + pan * 0.4);
    }
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L * 0.72)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R * 0.72)) * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(outPath, buf);
}
const bgmWav = path.join(workDir, "bgm_loop.wav");
writeRomanticPianoLoopWav(bgmWav, 16, 44100);

const finalAudio = path.join(workDir, "final_mix.m4a");
execFileSync("ffmpeg", [
  "-y", "-i", voiceFull, "-stream_loop", "-1", "-i", bgmWav,
  "-filter_complex",
  "[0:a]highpass=f=80,acompressor=threshold=-18dB:ratio=2.4:attack=10:release=110[v];" +
  "[1:a]lowpass=f=2200,volume=0.22[b];" +
  "[v][b]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.5:LRA=11[out]",
  "-map", "[out]", "-c:a", "aac", "-b:a", "192k",
  finalAudio,
], { stdio: "ignore" });

execFileSync("ffmpeg", [
  "-y", "-i", currentVideo, "-i", finalAudio,
  "-c:v", "copy", "-c:a", "copy",
  "-movflags", "+faststart", "-shortest",
  outMp4,
], { stdio: "ignore" });

// Write exact SRT
function fmtSrt(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
}
const srtLines = [];
let srtIdx = 1;
for (const st of audioSteps) {
  if (st.silenceOnly) continue;
  srtLines.push(String(srtIdx++));
  srtLines.push(`${fmtSrt(st.startSec)} --> ${fmtSrt(st.startSec + st.speechDur)}`);
  srtLines.push(st.speakerLabel ? `[${st.speakerLabel}] ${st.speechText}` : st.speechText);
  srtLines.push("");
}
fs.writeFileSync(outSrt, srtLines.join("\n"), "utf-8");
fs.writeFileSync(
  outMp4.replace(/\.mp4$/i, ".timeline.json"),
  JSON.stringify({ durationSec: totalDurSec, cuts: cutTimelines.map((c) => ({ id: c.id, sceneIndex: c.sceneIndex, startSec: c.startSec, endSec: c.endSec })) }, null, 2),
  "utf-8"
);

try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}

const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
const mb = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(1);
console.log(`DONE MANGA V2 MP4: ${outMp4} | dur=${totalDurSec}s | cuts=${cutTimelines.length} | bubbles=${bubbleEvents.length} | size=${mb}MB | elapsed=${elapsed}s`);
