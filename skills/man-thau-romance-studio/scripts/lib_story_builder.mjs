/**
 * Portable Story JSON Builder for Màn Thầu Romance Studio 2D (v1.1.0 — Supports VI & JA).
 *
 * - lang: "vi" (default) -> VieNeu-TTS "Ngọc Linh", ~4.1 Vietnamese words/sec (~7,400 words ≈ 30 min)
 * - lang: "ja"           -> Edge Neural "ja-JP-NanamiNeural", ~5.5 Japanese chars/sec (~9,900 chars ≈ 30 min)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STUDIO_DIR = path.resolve(__dirname, "..", "..", "..", "studio");
export const PROJECTS_DIR = path.join(STUDIO_DIR, "projects");

export const HL = (e = "calm", p = "none", pose = "idle", showPill = false) => ({
  id: "hero", x: 700, toX: 720, y: 920, scale: 1.38, facing: 1, pose, expression: e, prop: p, showPill,
});
export const HC = (e = "calm", p = "none", pose = "idle", showPill = false) => ({
  id: "hero", x: 960, toX: 980, y: 925, scale: 1.44, facing: 1, pose, expression: e, prop: p, showPill,
});
export const MR = (id, e = "calm", p = "none", pose = "idle", showPill = false) => ({
  id, x: 1210, toX: 1185, y: 915, scale: 1.42, facing: -1, pose, expression: e, prop: p, showPill,
});
export const HCL = (e = "blush", p = "none") => ({
  id: "hero", x: 815, toX: 830, y: 920, scale: 1.4, facing: 1, pose: "idle", expression: e, prop: p,
});
export const MCL = (id, e = "gentle_smile", p = "none") => ({
  id, x: 1105, toX: 1090, y: 915, scale: 1.44, facing: -1, pose: "idle", expression: e, prop: p,
});

export function buildStoryProject({
  id,
  title,
  lang = "vi",
  channelName,
  ttsEngine,
  voice,
  bgmMood = "romance",
  fps = 15,
  mascot,
  cast = {},
  thumbnail = {},
  chapters = [],
  projectsDir = PROJECTS_DIR,
}) {
  const isJa = lang === "ja";
  const resolvedEngine = ttsEngine || (isJa ? "edge" : "vieneu");
  const resolvedVoice = voice || (isJa ? "ja-JP-NanamiNeural" : "Ngọc Linh");
  const resolvedChannel = channelName || (isJa ? "スカッと朗読劇場" : "Màn Thầu Radio");

  fs.mkdirSync(projectsDir, { recursive: true });
  const scenes = [];
  let idx = 0;
  let totalUnits = 0;

  for (const ch of chapters) {
    for (let bi = 0; bi < ch.beats.length; bi++) {
      const b = ch.beats[bi];
      const text = b.text.trim().replace(/\s+/g, isJa ? "" : " ");
      const units = isJa ? text.replace(/\s+/g, "").length : text.split(/\s+/).length;
      totalUnits += units;
      const estSec = Math.max(10, Math.round((units / (isJa ? 5.5 : 4.1)) * 10) / 10);
      idx++;
      scenes.push({
        id: `s${idx}`,
        title: `${ch.shortTitle} · ${isJa ? `シーン${bi + 1}` : `Cảnh ${bi + 1}`}`,
        background: b.bg,
        duration: estSec,
        narration: text,
        speakerId: b.speaker || "hero",
        dayBanner: bi === 0 ? { title: ch.bannerTitle, subtitle: ch.bannerSub } : undefined,
        ruleHeader: b.header || "",
        ruleAccent: b.headerAccent || "#fce7f3",
        fx: b.fx || "",
        sfx: b.sfx || (bi === 0 ? "heart_chime" : ""),
        sfxGain: b.sfx ? 0.46 : 0.40,
        camera: {
          zoomStart: bi % 2 === 0 ? 1.0 : 1.045,
          zoomEnd: bi % 2 === 0 ? 1.055 : 1.0,
          panXStart: bi % 3 === 0 ? -16 : bi % 3 === 1 ? 14 : 0,
          panXEnd: bi % 3 === 0 ? 16 : bi % 3 === 1 ? -14 : 0,
          panYStart: 0,
          panYEnd: 0,
          shake: b.shake || 0,
        },
        actors: b.actors || [],
        zombies: [],
      });
    }
  }

  const totalSec = scenes.reduce((s, sc) => s + sc.duration, 0);
  const estMin = Math.round((totalSec / 60) * 10) / 10;
  const project = {
    id,
    title,
    lang,
    channel: { name: resolvedChannel, mascot },
    cast,
    tts: { engine: resolvedEngine, voice: resolvedVoice, refAudio: "" },
    settings: { fps, bgmMood, bgmLevel: 0.24, burnCaptions: false, encoder: "auto" },
    thumbnail,
    scenes,
  };
  const outPath = path.join(projectsDir, `${id}.json`);
  fs.writeFileSync(outPath, JSON.stringify(project, null, 2), "utf-8");
  console.log(
    `BUILT ${id} [${lang.toUpperCase()} · ${resolvedVoice}]: ${scenes.length} scenes | ${totalUnits} ${isJa ? "chars" : "words"} | est ~${estMin} min -> ${outPath}`
  );
  return { outPath, totalUnits, estMin };
}
