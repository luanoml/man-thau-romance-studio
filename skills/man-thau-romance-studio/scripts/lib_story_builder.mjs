/**
 * Portable Story JSON Builder for Màn Thầu Romance Studio 2D.
 * Defaults to VieNeu-TTS voice "Ngọc Linh" and ~4.1 Vietnamese words/sec timing (~30 min = ~7,400 words).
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
  channelName = "Màn Thầu Radio",
  voice = "Ngọc Linh",
  bgmMood = "romance",
  fps = 15,
  mascot,
  cast = {},
  thumbnail = {},
  chapters = [],
  projectsDir = PROJECTS_DIR,
}) {
  fs.mkdirSync(projectsDir, { recursive: true });
  const scenes = [];
  let idx = 0;
  for (const ch of chapters) {
    for (let bi = 0; bi < ch.beats.length; bi++) {
      const b = ch.beats[bi];
      const text = b.text.trim().replace(/\s+/g, " ");
      const words = text.split(/\s+/).length;
      const estSec = Math.max(10, Math.round((words / 4.1) * 10) / 10);
      idx++;
      scenes.push({
        id: `s${idx}`,
        title: `${ch.shortTitle} · Cảnh ${bi + 1}`,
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
  const totalWords = scenes.reduce((s, sc) => s + sc.narration.split(/\s+/).length, 0);
  const estMin = Math.round((totalWords / 4.1 / 60) * 10) / 10;
  const project = {
    id,
    title,
    channel: { name: channelName, mascot },
    cast,
    tts: { engine: "vieneu", voice, refAudio: "" },
    settings: { fps, bgmMood, bgmLevel: 0.24, burnCaptions: false, encoder: "auto" },
    thumbnail,
    scenes,
  };
  const outPath = path.join(projectsDir, `${id}.json`);
  fs.writeFileSync(outPath, JSON.stringify(project, null, 2), "utf-8");
  console.log(`BUILT ${id}: ${scenes.length} scenes | ${totalWords} words | est ~${estMin} min -> ${outPath}`);
  return { outPath, totalWords, estMin };
}
