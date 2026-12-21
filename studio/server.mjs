#!/usr/bin/env node
/**
 * survival-studio · server.mjs
 * Local Web Studio Server (UI + Live Preview + VieNeu-TTS API + Async 1080p MP4 & Thumbnail Renderer).
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { STUDIO_ROOT, getPythonExe, detectGpuEncoder, renderSurvivalVideo } from "./cli.mjs";
import {
  DEFAULT_AI_CONFIG,
  PROVIDER_DEFAULTS,
  directStoryboardWithAi,
  generateCastFromScript,
  generateThumbnailConcepts,
  generateCustomBackground,
  generateCustomProp,
  testAiConnection,
} from "./engine/ai-director.mjs";

const execFileAsync = promisify(execFile);
const PY_ENV = { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8", HF_HUB_DISABLE_SYMLINKS_WARNING: "1" };
const AI_CONFIG_PATH = path.join(STUDIO_ROOT, ".ai-config.json");

function loadAiConfig() {
  try {
    if (fs.existsSync(AI_CONFIG_PATH)) {
      return { ...DEFAULT_AI_CONFIG, ...JSON.parse(fs.readFileSync(AI_CONFIG_PATH, "utf-8")) };
    }
  } catch {}
  return { ...DEFAULT_AI_CONFIG };
}

function saveAiConfig(nextCfg) {
  const prev = loadAiConfig();
  const merged = {
    provider: ["free", "gemini", "groq", "grok", "openai", "claude"].includes(nextCfg.provider) ? nextCfg.provider : "free",
    model: String(nextCfg.model || "").trim(),
    baseUrl: String(nextCfg.baseUrl || "").trim(),
    apiKey: nextCfg.apiKey === "__KEEP__" ? prev.apiKey : String(nextCfg.apiKey || "").trim(),
  };
  fs.writeFileSync(AI_CONFIG_PATH, JSON.stringify(merged, null, 2), "utf-8");
  return merged;
}

// Load optional .env file from STUDIO_ROOT (zero external dependency)
const envFilePath = path.join(STUDIO_ROOT, ".env");
if (fs.existsSync(envFilePath)) {
  for (const rawLine of fs.readFileSync(envFilePath, "utf-8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

const PORT = Number(process.env.PORT || 4177);
const HOST = process.env.HOST || "127.0.0.1";
const STUDIO_USER = process.env.STUDIO_USER || "admin";
const STUDIO_PASSWORD = process.env.STUDIO_PASSWORD || "";
const PROJECTS_DIR = path.join(STUDIO_ROOT, "projects");
const OUTPUT_DIR = path.join(STUDIO_ROOT, "output");
const VOICES_DIR = path.join(PROJECTS_DIR, "voices");
const PREVIEW_DIR = path.join(OUTPUT_DIR, "previews");

for (const d of [PROJECTS_DIR, OUTPUT_DIR, VOICES_DIR, PREVIEW_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".srt": "text/plain; charset=utf-8",
};

const renderJobs = new Map();
let cachedVoices = null;

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf-8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sanitizeId(raw) {
  return String(raw || "project")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
}

function autoConvertScriptToScenes(rawText, baseProject) {
  const paragraphs = String(rawText || "")
    .split(/\n\s*\n+|\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const bgCycle = [
    "hospital_corridor",
    "stairwell_cutaway",
    "reading_room",
    "glass_skybridge",
    "supermarket_aisle",
    "library_night",
    "apartment_balcony",
    "dark_kitchen",
    "radio_closeup",
  ];
  const sfxMap = {
    hospital_corridor: "alarm",
    stairwell_cutaway: "footsteps",
    reading_room: "heartbeat",
    glass_skybridge: "zombie_groan",
    supermarket_aisle: "door_creak",
    library_night: "whoosh",
    apartment_balcony: "zombie_groan",
    dark_kitchen: "heartbeat",
    radio_closeup: "radio_static",
    road_escape: "engine_rumble",
  };

  return paragraphs.map((p, idx) => {
    const isLast = idx === paragraphs.length - 1 && paragraphs.length >= 3;
    const lower = p.toLowerCase();
    let bg = bgCycle[idx % bgCycle.length];
    if (lower.includes("cầu thang") || lower.includes("thang máy")) bg = "stairwell_cutaway";
    else if (lower.includes("radio") || lower.includes("tần số") || lower.includes("tín hiệu")) bg = "radio_closeup";
    else if (lower.includes("siêu thị") || lower.includes("đồ hộp")) bg = "supermarket_aisle";
    else if (lower.includes("thư viện") || lower.includes("bàn học")) bg = "library_night";
    else if (lower.includes("ban công") || lower.includes("chung cư")) bg = "apartment_balcony";
    else if (lower.includes("hành lang kính") || lower.includes("sân trường") || lower.includes("sân")) bg = "glass_skybridge";
    else if (lower.includes("im lặng") || lower.includes("chốt cửa") || lower.includes("phòng")) bg = "reading_room";
    else if (lower.includes("chia nước") || lower.includes("ngụm") || lower.includes("chai nước")) bg = "infographic_dark";
    if (isLast && (lower.includes("chọn") || lower.includes("a hay b") || lower.includes("bình luận"))) {
      bg = "road_escape";
    }

    const dayMatch = p.match(/(ngày\s+\d+|đêm\s+đầu\s+tiên)/i);
    const estDur = Math.max(4.5, Math.min(18, Math.round((p.split(/\s+/).length / 2.9 + 1.2) * 10) / 10));

    const scene = {
      id: `scene-${idx + 1}`,
      label: `Cảnh ${idx + 1}${dayMatch ? ` - ${dayMatch[0]}` : ""}`,
      background: bg,
      duration: estDur,
      sfx: sfxMap[bg] || "whoosh",
      narration: p,
      camera: { zoomStart: 1.0, zoomEnd: 1.05 },
      actors:
        bg === "radio_closeup" || bg === "road_escape" || bg === "infographic_dark"
          ? []
          : [
              {
                id: "hero",
                x: 680,
                toX: 780,
                y: bg === "stairwell_cutaway" ? 760 : bg === "glass_skybridge" ? 582 : 825,
                toY: bg === "stairwell_cutaway" ? 690 : bg === "glass_skybridge" ? 582 : 825,
                scale: bg === "glass_skybridge" ? 0.96 : 1.16,
                facing: 1,
                pose: lower.includes("im lặng") ? "shush" : lower.includes("rón rén") || bg === "stairwell_cutaway" ? "sneak" : "walk",
                expression: lower.includes("hoảng") || lower.includes("sợ") || lower.includes("zombie") ? "scared" : "worried",
                prop: baseProject?.channel?.mascot?.prop || "flashlight",
                flashlightOn: bg === "hospital_corridor" || bg === "supermarket_aisle",
                showPill: idx === 0,
              },
            ],
      zombies:
        bg === "stairwell_cutaway"
          ? [
              { x: 1290, toX: 1240, y: 538, scale: 1.05, facing: -1, silhouette: true },
              { x: 1520, toX: 1470, y: 538, scale: 1.05, facing: -1, silhouette: true },
            ]
          : lower.includes("zombie") && bg !== "radio_closeup" && bg !== "road_escape"
          ? [{ x: 1540, toX: 1430, y: bg === "glass_skybridge" ? 1020 : 825, scale: 1.12, facing: -1, silhouette: bg !== "glass_skybridge" }]
          : [],
    };

    if (dayMatch) {
      scene.dayBanner = { title: dayMatch[0].toUpperCase(), subtitle: "" };
    }
    if (lower.includes("im lặng")) {
      scene.ruleHeader = "MUỐN SỐNG THÌ PHẢI IM LẶNG";
    } else if (lower.includes("thang máy")) {
      scene.ruleHeader = "THANG MÁY ĐÃ TẮT";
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
        optionA: { title: "PHƯƠNG ÁN A", points: ["Nhanh hơn nhưng nhiều nguy hiểm", "Rủi ro chạm trán đám đông"] },
        optionB: { title: "PHƯƠNG ÁN B", points: ["Vắng và kín đáo hơn", "Tốn thêm thời gian & nhiên liệu"] },
        cta: "VIẾT A HOẶC B VÀO BÌNH LUẬN CHO PHẦN 2!",
      };
    }
    return scene;
  });
}

function serveStatic(req, res, rootDir, relPath) {
  const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, "");
  const abs = path.join(rootDir, safePath);
  if (!abs.startsWith(rootDir) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(abs).toLowerCase();
  const stat = fs.statSync(abs);

  // Support HTTP Range for smooth MP4/WAV seeking in browser
  const range = req.headers.range;
  if (range && (ext === ".mp4" || ext === ".wav" || ext === ".mp3")) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Type": MIME[ext] || "application/octet-stream",
    });
    fs.createReadStream(abs, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Content-Length": stat.size,
    "Cache-Control": ext === ".html" || ext === ".js" ? "no-cache" : "no-store",
  });
  fs.createReadStream(abs).pipe(res);
}

function checkAuth(req, res) {
  if (!STUDIO_PASSWORD) return true;
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Basic ")) {
    const decoded = Buffer.from(auth.slice(6), "base64").toString("utf-8");
    const sep = decoded.indexOf(":");
    const user = sep >= 0 ? decoded.slice(0, sep) : "";
    const pass = sep >= 0 ? decoded.slice(sep + 1) : "";
    if (user === STUDIO_USER && pass === STUDIO_PASSWORD) return true;
  }
  res.writeHead(401, {
    "WWW-Authenticate": 'Basic realm="Survival Studio 2D"',
    "Content-Type": "text/plain; charset=utf-8",
  });
  res.end("Yêu cầu đăng nhập (STUDIO_USER / STUDIO_PASSWORD).");
  return false;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || "/", `http://${req.headers.host || `127.0.0.1:${PORT}`}`);
    const pathname = decodeURIComponent(urlObj.pathname);

    if (pathname === "/api/health" && req.method === "GET") {
      const gpuInfo = await detectGpuEncoder();
      return sendJson(res, 200, {
        ok: true,
        service: "survival-studio",
        version: "1.2.0",
        host: HOST,
        port: PORT,
        authEnabled: Boolean(STUDIO_PASSWORD),
        gpu: gpuInfo.gpu,
        encoder: gpuInfo.codec,
        encoderLabel: gpuInfo.label,
      });
    }

    if (!checkAuth(req, res)) return;

    // API Routes
    if (pathname === "/api/projects" && req.method === "GET") {
      const files = fs
        .readdirSync(PROJECTS_DIR)
        .filter((f) => f.endsWith(".json"))
        .map((f) => {
          const p = JSON.parse(fs.readFileSync(path.join(PROJECTS_DIR, f), "utf-8"));
          return {
            id: path.basename(f, ".json"),
            title: p.title || f,
            sceneCount: (p.scenes || []).length,
            updatedAt: fs.statSync(path.join(PROJECTS_DIR, f)).mtimeMs,
          };
        })
        .sort((a, b) => b.updatedAt - a.updatedAt);
      return sendJson(res, 200, { projects: files });
    }

    if (pathname.startsWith("/api/projects/") && req.method === "GET") {
      const id = sanitizeId(pathname.slice("/api/projects/".length));
      const fpath = path.join(PROJECTS_DIR, `${id}.json`);
      if (!fs.existsSync(fpath)) return sendJson(res, 404, { error: "Project not found" });
      return sendJson(res, 200, JSON.parse(fs.readFileSync(fpath, "utf-8")));
    }

    if (pathname.startsWith("/api/projects/") && req.method === "POST") {
      const id = sanitizeId(pathname.slice("/api/projects/".length));
      const body = await readJsonBody(req);
      body.id = id;
      const fpath = path.join(PROJECTS_DIR, `${id}.json`);
      fs.writeFileSync(fpath, JSON.stringify(body, null, 2), "utf-8");
      return sendJson(res, 200, { ok: true, id, path: fpath });
    }

    if (pathname === "/api/voices" && req.method === "GET") {
      const defaultEdgeVoices = [
        { id: "vi-VN-NamMinhNeural", lang: "vi", label: "🇻🇳 Nam Minh (Tiếng Việt · Nam Bắc)" },
        { id: "vi-VN-HoaiMyNeural", lang: "vi", label: "🇻🇳 Hoài My (Tiếng Việt · Nữ Bắc)" },
        { id: "en-US-AndrewMultilingualNeural", lang: "en-US", label: "🇺🇸 Andrew HD (US English · Nam kể chuyện tự nhiên)" },
        { id: "en-US-BrianMultilingualNeural", lang: "en-US", label: "🇺🇸 Brian HD (US English · Nam trầm · Tài liệu)" },
        { id: "en-US-ChristopherNeural", lang: "en-US", label: "🇺🇸 Christopher (US English · Nam kịch tính)" },
        { id: "en-US-GuyNeural", lang: "en-US", label: "🇺🇸 Guy (US English · Nam phóng sự)" },
        { id: "en-US-AvaMultilingualNeural", lang: "en-US", label: "🇺🇸 Ava HD (US English · Nữ tự nhiên)" },
        { id: "en-US-EmmaMultilingualNeural", lang: "en-US", label: "🇺🇸 Emma HD (US English · Nữ kể chuyện)" },
        { id: "en-US-AriaNeural", lang: "en-US", label: "🇺🇸 Aria (US English · Nữ cảm xúc)" },
        { id: "ja-JP-KeitaNeural", lang: "ja-JP", label: "🇯🇵 Keita (Tiếng Nhật · Nam tự nhiên)" },
        { id: "ja-JP-NanamiNeural", lang: "ja-JP", label: "🇯🇵 Nanami (Tiếng Nhật · Nữ kể chuyện tự nhiên)" },
        { id: "en-US-AndrewMultilingualNeural::ja", lang: "ja-JP", label: "🇯🇵 Andrew Multilingual (Tiếng Nhật · Nam trầm ấm)" },
        { id: "en-US-BrianMultilingualNeural::ja", lang: "ja-JP", label: "🇯🇵 Brian Multilingual (Tiếng Nhật · Nam tài liệu)" },
        { id: "en-US-AvaMultilingualNeural::ja", lang: "ja-JP", label: "🇯🇵 Ava Multilingual (Tiếng Nhật · Nữ mềm mại)" },
      ];
      if (!cachedVoices || !cachedVoices.vieneuAvailable || urlObj.searchParams.get("refresh") === "1") {
        const pyExe = getPythonExe();
        try {
          const { stdout } = await execFileAsync(
            pyExe,
            [path.join(STUDIO_ROOT, "tts", "vieneu_tts.py"), "--list-voices"],
            { maxBuffer: 5 * 1024 * 1024, timeout: 300000, env: PY_ENV }
          );
          const parsed = JSON.parse(stdout.trim().split("\n").pop());
          parsed.pythonExe = pyExe;
          if (!Array.isArray(parsed.vieneuVoices)) parsed.vieneuVoices = [];
          if (!Array.isArray(parsed.edgeVoices) || !parsed.edgeVoices.length) parsed.edgeVoices = defaultEdgeVoices;
          cachedVoices = parsed;
        } catch (err) {
          cachedVoices = {
            vieneuAvailable: false,
            pythonExe: pyExe,
            error: (err.stderr || err.message || String(err)).slice(-500),
            vieneuVoices: [],
            edgeVoices: defaultEdgeVoices,
          };
        }
      }
      return sendJson(res, 200, cachedVoices);
    }

    if (pathname === "/api/ai-config" && req.method === "GET") {
      const cfg = loadAiConfig();
      return sendJson(res, 200, {
        provider: cfg.provider,
        model: cfg.model,
        baseUrl: cfg.baseUrl,
        hasApiKey: Boolean(cfg.apiKey),
        maskedKey: cfg.apiKey ? `${cfg.apiKey.slice(0, 4)}••••${cfg.apiKey.slice(-4)}` : "",
        defaults: PROVIDER_DEFAULTS,
      });
    }

    if (pathname === "/api/ai-config" && req.method === "POST") {
      const body = await readJsonBody(req);
      const saved = saveAiConfig(body);
      return sendJson(res, 200, {
        ok: true,
        provider: saved.provider,
        model: saved.model,
        baseUrl: saved.baseUrl,
        hasApiKey: Boolean(saved.apiKey),
        maskedKey: saved.apiKey ? `${saved.apiKey.slice(0, 4)}••••${saved.apiKey.slice(-4)}` : "",
      });
    }

    if (pathname === "/api/ai-test" && req.method === "POST") {
      const body = await readJsonBody(req);
      const saved = loadAiConfig();
      const testCfg = {
        provider: body.provider || saved.provider,
        model: body.model !== undefined ? body.model : saved.model,
        baseUrl: body.baseUrl !== undefined ? body.baseUrl : saved.baseUrl,
        apiKey: body.apiKey && body.apiKey !== "__KEEP__" ? body.apiKey : saved.apiKey,
      };
      try {
        const resTest = await testAiConnection(testCfg);
        return sendJson(res, 200, resTest);
      } catch (err) {
        return sendJson(res, 200, { ok: false, message: `Lỗi kết nối: ${err.message}` });
      }
    }

    if (pathname === "/api/tts-preview" && req.method === "POST") {
      const body = await readJsonBody(req);
      const text = String(body.text || "").trim();
      if (!text) return sendJson(res, 400, { error: "Thiếu nội dung lời thoại để đọc thử" });
      const engine = body.engine || "vieneu";
      const voice = body.voice || "";
      const refAudio = body.refAudio || "";
      const hash = crypto.createHash("md5").update(`${engine}|${voice}|${refAudio}|${text}`).digest("hex").slice(0, 12);
      const wavName = `preview-${hash}.wav`;
      const wavPath = path.join(PREVIEW_DIR, wavName);

      if (!fs.existsSync(wavPath)) {
        const pyExe = getPythonExe();
        const args = [
          path.join(STUDIO_ROOT, "tts", "vieneu_tts.py"),
          "--text",
          text,
          "--engine",
          engine,
          "--out-wav",
          wavPath,
        ];
        if (voice) args.push("--voice", voice);
        if (refAudio) args.push("--ref-audio", refAudio);
        await execFileAsync(pyExe, args, { maxBuffer: 10 * 1024 * 1024, timeout: 180000, env: PY_ENV });
      }
      return sendJson(res, 200, { ok: true, audioUrl: `/output/previews/${wavName}` });
    }

    if (pathname === "/api/upload-ref-voice" && req.method === "POST") {
      const body = await readJsonBody(req, 30 * 1024 * 1024);
      const name = sanitizeId(body.filename || "custom-voice");
      const ext = path.extname(body.filename || ".wav").toLowerCase() || ".wav";
      const buf = Buffer.from(body.base64 || "", "base64");
      if (!buf.length) return sendJson(res, 400, { error: "File âm thanh trống" });
      const savePath = path.join(VOICES_DIR, `${name}-${Date.now()}${ext}`);
      fs.writeFileSync(savePath, buf);
      return sendJson(res, 200, { ok: true, refAudio: savePath, filename: path.basename(savePath) });
    }

    if (pathname === "/api/ai-generate-cast" && req.method === "POST") {
      const body = await readJsonBody(req);
      const aiCfg = loadAiConfig();
      const result = await generateCastFromScript(body.script || "", body.project || {}, aiCfg);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname === "/api/ai-thumbnails" && req.method === "POST") {
      const body = await readJsonBody(req);
      const aiCfg = loadAiConfig();
      const result = await generateThumbnailConcepts(body.project || {}, aiCfg);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname === "/api/ai-generate-bg" && req.method === "POST") {
      const body = await readJsonBody(req);
      const aiCfg = loadAiConfig();
      const result = await generateCustomBackground(body.description || "", body.project || {}, aiCfg);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname === "/api/ai-generate-prop" && req.method === "POST") {
      const body = await readJsonBody(req);
      const aiCfg = loadAiConfig();
      const result = await generateCustomProp(body.description || "", body.project || {}, aiCfg);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname === "/api/auto-storyboard" && req.method === "POST") {
      const body = await readJsonBody(req);
      const aiCfg = loadAiConfig();
      const directed = await directStoryboardWithAi(body.script || "", body.project || {}, aiCfg, {
        autoAssets: body.autoAssets !== false,
      });
      return sendJson(res, 200, { ok: true, ...directed });
    }

    if (pathname === "/api/render" && req.method === "POST") {
      const body = await readJsonBody(req);
      const project = body.project;
      if (!project || !Array.isArray(project.scenes) || !project.scenes.length) {
        return sendJson(res, 400, { error: "Dự án chưa có cảnh nào để render" });
      }
      const slug = sanitizeId(project.id || "survival-video");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const mp4Name = `${slug}-${stamp}.mp4`;
      const thumbName = `${slug}-${stamp}-thumb.png`;
      const srtName = `${slug}-${stamp}.srt`;
      const jobId = crypto.randomUUID().slice(0, 8);

      const job = {
        id: jobId,
        stage: "queued",
        pct: 2,
        message: "Đang khởi tạo tiến trình render...",
        done: false,
        error: null,
        result: null,
      };
      renderJobs.set(jobId, job);

      renderSurvivalVideo({
        project,
        outMp4: path.join(OUTPUT_DIR, mp4Name),
        outThumb: path.join(OUTPUT_DIR, thumbName),
        outSrt: path.join(OUTPUT_DIR, srtName),
        fps: Number(project?.settings?.fps || 30),
        onProgress: ({ stage, pct, message }) => {
          job.stage = stage;
          job.pct = pct;
          job.message = message;
        },
      })
        .then((result) => {
          job.done = true;
          job.stage = "done";
          job.pct = 100;
          job.message = "Hoàn tất xuất video MP4 1080p & Thumbnail!";
          job.result = {
            ...result,
            mp4Url: `/output/${mp4Name}`,
            thumbUrl: `/output/${thumbName}`,
            srtUrl: `/output/${srtName}`,
          };
        })
        .catch((err) => {
          job.done = true;
          job.stage = "error";
          job.error = err.message || String(err);
          job.message = `Lỗi render: ${job.error}`;
        });

      return sendJson(res, 200, { ok: true, jobId });
    }

    if (pathname.startsWith("/api/render/") && req.method === "GET") {
      const jobId = pathname.slice("/api/render/".length);
      const job = renderJobs.get(jobId);
      if (!job) return sendJson(res, 404, { error: "Không tìm thấy tiến trình render" });
      return sendJson(res, 200, job);
    }

    // Static assets
    if (pathname === "/" || pathname === "/index.html") {
      return serveStatic(req, res, path.join(STUDIO_ROOT, "web"), "index.html");
    }
    if (pathname.startsWith("/engine/")) {
      return serveStatic(req, res, path.join(STUDIO_ROOT, "engine"), pathname.slice("/engine/".length));
    }
    if (pathname.startsWith("/output/")) {
      return serveStatic(req, res, OUTPUT_DIR, pathname.slice("/output/".length));
    }
    if (pathname.startsWith("/web/")) {
      return serveStatic(req, res, path.join(STUDIO_ROOT, "web"), pathname.slice("/web/".length));
    }

    res.writeHead(404);
    res.end("Not found");
  } catch (err) {
    console.error("[Server Error]", err);
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Survival Studio 2D đang chạy tại: http://127.0.0.1:${PORT}`);
  if (HOST === "0.0.0.0") {
    const nets = os.networkInterfaces();
    for (const ifaces of Object.values(nets)) {
      for (const iface of ifaces || []) {
        if (iface.family === "IPv4" && !iface.internal) {
          console.log(`Truy cập cùng mạng LAN / Wi-Fi:   http://${iface.address}:${PORT}`);
        }
      }
    }
  }
  if (STUDIO_PASSWORD) {
    console.log(`Bảo mật Basic Auth: ĐÃ BẬT (tài khoản: ${STUDIO_USER})`);
  }
});
