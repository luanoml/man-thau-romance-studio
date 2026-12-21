#!/usr/bin/env node
/**
 * survival-studio · cli.mjs
 * End-to-End 2D Survival Animation Render Pipeline:
 * 1. Runs VieNeu-TTS (or edge-tts fallback) per scene -> synced voice.wav + timeline.json + captions.srt
 * 2. Mixes procedural survival Foley SFX + dark ambient BGM + sidechain voice ducking -> -14 LUFS mix.wav
 * 3. Renders deterministic 1920x1080 30fps H.264 MP4 via headless Chrome + FFmpeg image2pipe
 * 4. Renders 1280x720 YouTube Thumbnail PNG
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { launchHeadlessBrowser } from "./engine/browser.mjs";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STUDIO_ROOT = __dirname;

let cachedGpuInfo = null;

/**
 * Probe available hardware H.264 GPU encoder (NVIDIA NVENC -> Intel QSV -> AMD AMF -> CPU libx264).
 */
export async function detectGpuEncoder() {
  if (cachedGpuInfo) return cachedGpuInfo;
  const candidates = [
    {
      codec: "h264_nvenc",
      label: "NVIDIA GPU (NVENC)",
      gpu: true,
      args: ["-c:v", "h264_nvenc", "-preset", "p4", "-rc", "vbr", "-cq", "22", "-b:v", "0"],
    },
    {
      codec: "h264_qsv",
      label: "Intel GPU (QuickSync)",
      gpu: true,
      args: ["-c:v", "h264_qsv", "-preset", "faster", "-global_quality", "22"],
    },
    {
      codec: "h264_amf",
      label: "AMD GPU (AMF)",
      gpu: true,
      args: ["-c:v", "h264_amf", "-quality", "balanced", "-rc", "cqp", "-qp_i", "22", "-qp_p", "22"],
    },
  ];

  let encoderList = "";
  try {
    const { stdout } = await execFileAsync("ffmpeg", ["-hide_banner", "-encoders"], { timeout: 8000 });
    encoderList = stdout;
  } catch {
    encoderList = "";
  }

  for (const c of candidates) {
    if (!encoderList.includes(c.codec)) continue;
    try {
      await execFileAsync(
        "ffmpeg",
        [
          "-hide_banner",
          "-loglevel",
          "error",
          "-f",
          "lavfi",
          "-i",
          "color=c=black:s=256x256:d=0.05",
          "-frames:v",
          "2",
          ...c.args,
          "-pix_fmt",
          "yuv420p",
          "-f",
          "null",
          "-",
        ],
        { timeout: 10000 }
      );
      cachedGpuInfo = c;
      return cachedGpuInfo;
    } catch {
      // Hardware encoder listed in FFmpeg build, but hardware/driver not present on this PC
    }
  }

  cachedGpuInfo = {
    codec: "libx264",
    label: "CPU (libx264)",
    gpu: false,
    args: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20"],
  };
  return cachedGpuInfo;
}

export function getPythonExe() {
  if (process.env.PYTHON_BIN && fs.existsSync(process.env.PYTHON_BIN)) {
    return process.env.PYTHON_BIN;
  }
  const winVenv = path.join(STUDIO_ROOT, ".venv", "Scripts", "python.exe");
  if (fs.existsSync(winVenv)) return winVenv;
  const unixVenv = path.join(STUDIO_ROOT, ".venv", "bin", "python");
  if (fs.existsSync(unixVenv)) return unixVenv;
  return process.platform === "win32" ? "python" : "python3";
}

function startEngineServer(rootDir) {
  const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".wav": "audio/wav",
    ".mp4": "video/mp4",
  };
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const abs = path.join(rootDir, urlPath.replace(/^\/+/, ""));
      if (!abs.startsWith(rootDir) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(abs).toLowerCase();
      res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
      fs.createReadStream(abs).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

export async function renderSurvivalVideo({
  project,
  outMp4,
  outThumb = null,
  outSrt = null,
  fps = 30,
  ttsEngine = null,
  ttsVoice = null,
  refAudio = null,
  onProgress = null,
}) {
  const report = (stage, pct, message) => {
    if (typeof onProgress === "function") onProgress({ stage, pct, message });
  };

  const workProject = structuredClone(project);
  const absMp4 = path.resolve(outMp4);
  fs.mkdirSync(path.dirname(absMp4), { recursive: true });
  const absThumb = outThumb ? path.resolve(outThumb) : absMp4.replace(/\.mp4$/i, "-thumb.png");
  const absSrt = outSrt ? path.resolve(outSrt) : absMp4.replace(/\.mp4$/i, ".srt");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "survival-render-"));
  const pyExe = getPythonExe();

  try {
    // 1. TTS synthesis per scene (VieNeu-TTS primary, edge-tts fallback)
    const chosenEngine = ttsEngine || workProject?.tts?.engine || "vieneu";
    const chosenVoice = ttsVoice !== null ? ttsVoice : workProject?.tts?.voice || "";
    const chosenRef = refAudio || workProject?.tts?.refAudio || "";

    report("tts", 8, `Đang tạo giọng đọc tiếng Việt (${chosenEngine === "vieneu" ? "VieNeu-TTS" : "Edge-TTS"})...`);
    const tmpProjectPath = path.join(tmpDir, "project.json");
    const voiceWavPath = path.join(tmpDir, "voice.wav");
    const timelinePath = path.join(tmpDir, "timeline.json");
    fs.writeFileSync(tmpProjectPath, JSON.stringify(workProject, null, 2), "utf-8");

    const ttsArgs = [
      path.join(STUDIO_ROOT, "tts", "vieneu_tts.py"),
      "--project",
      tmpProjectPath,
      "--engine",
      chosenEngine,
      "--out-wav",
      voiceWavPath,
      "--out-timeline",
      timelinePath,
      "--out-srt",
      absSrt,
    ];
    if (chosenVoice) ttsArgs.push("--voice", chosenVoice);
    if (chosenRef) ttsArgs.push("--ref-audio", chosenRef);

    const { stdout: ttsOut } = await execFileAsync(pyExe, ttsArgs, {
      maxBuffer: 20 * 1024 * 1024,
      env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8", HF_HUB_DISABLE_SYMLINKS_WARNING: "1" },
    });
    const ttsResult = JSON.parse(ttsOut.trim().split("\n").pop());

    // Sync scene durations with actual synthesized voice durations
    let totalDuration = 0;
    const sfxEvents = [];
    for (let i = 0; i < workProject.scenes.length; i++) {
      const sc = workProject.scenes[i];
      const tInfo = ttsResult.scenes[i];
      if (tInfo) {
        sc.duration = tInfo.duration;
      }
      const scStart = totalDuration;
      if (sc.sfx) {
        sfxEvents.push({ t: scStart + 0.08, sfx: sc.sfx, gain: Number(sc.sfxGain ?? 0.8) });
      }
      if (sc.dayBanner) {
        const isRom = ["romance", "ancient"].includes(workProject?.settings?.bgmMood);
        sfxEvents.push({ t: scStart, sfx: isRom ? "heart_chime" : "day_boom", gain: isRom ? 0.52 : 0.72 });
      }
      if (i > 0) {
        const isRom = ["romance", "ancient"].includes(workProject?.settings?.bgmMood);
        sfxEvents.push({ t: Math.max(0, scStart - 0.12), sfx: isRom ? "page_turn" : "whoosh", gain: 0.28 });
      }
      totalDuration += Number(sc.duration) || 4.0;
    }

    report("audio", 28, "Đang mix nhạc nền sinh tồn, tiếng động (SFX) và chuẩn hóa -14 LUFS...");
    const eventsPath = path.join(tmpDir, "events.json");
    const mixWavPath = path.join(tmpDir, "mix.wav");
    fs.writeFileSync(eventsPath, JSON.stringify(sfxEvents, null, 2), "utf-8");

    await execFileAsync(
      pyExe,
      [
        path.join(STUDIO_ROOT, "tts", "audio_mix.py"),
        "--duration",
        String(totalDuration),
        "--voice",
        voiceWavPath,
        "--events-json",
        eventsPath,
        "--bgm-level",
        String(workProject?.settings?.bgmLevel ?? 0.22),
        "--mood",
        String(workProject?.settings?.bgmMood || "tense"),
        "--out",
        mixWavPath,
      ],
      { maxBuffer: 10 * 1024 * 1024 }
    );

    // 3. Render video frames & thumbnail via headless Chrome + FFmpeg (GPU accelerated if available)
    const forceCpu = workProject?.settings?.encoder === "cpu";
    const encInfo = forceCpu
      ? { codec: "libx264", label: "CPU (libx264)", gpu: false, args: ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20"] }
      : await detectGpuEncoder();

    report("render", 40, `Đang khởi chạy trình render 1080p [${encInfo.label}]...`);
    const srv = await startEngineServer(STUDIO_ROOT);
    const browser = await launchHeadlessBrowser();

    try {
      // 3a. Thumbnail PNG (1280x720)
      if (absThumb) {
        fs.mkdirSync(path.dirname(absThumb), { recursive: true });
        const tCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
        const tPage = await tCtx.newPage();
        await tPage.goto(`${srv.baseUrl}/engine/capture.html?mode=thumbnail`, { waitUntil: "networkidle" });
        await tPage.waitForFunction(() => window.STAGE_LOADED === true, null, { timeout: 10000 });
        await tPage.evaluate((proj) => window.loadProject(proj), workProject);
        await tPage.screenshot({ path: absThumb, type: "png" });
        await tCtx.close();
      }

      // 3b. Full 1920x1080 MP4
      const vCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const vPage = await vCtx.newPage();
      await vPage.goto(`${srv.baseUrl}/engine/capture.html?mode=video`, { waitUntil: "networkidle" });
      await vPage.waitForFunction(() => window.STAGE_LOADED === true, null, { timeout: 10000 });
      await vPage.evaluate((proj) => window.loadProject(proj), workProject);

      const totalFrames = Math.max(1, Math.ceil(totalDuration * fps));
      const ffArgs = [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-r",
        String(fps),
        "-i",
        "-",
        "-i",
        mixWavPath,
        ...encInfo.args,
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        "-shortest",
        absMp4,
      ];

      const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "ignore", "pipe"] });
      let ffErr = "";
      ff.stderr.on("data", (d) => {
        ffErr += d.toString();
      });

      const ffDone = new Promise((resolve, reject) => {
        ff.on("error", reject);
        ff.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg exited ${code}: ${ffErr.slice(-500)}`));
        });
      });

      for (let f = 0; f < totalFrames; f++) {
        const t = f / fps;
        // Fast direct canvas JPEG extraction (skips full compositor screenshot overhead)
        const b64 = await vPage.evaluate((sec) => window.renderFrameJpeg(sec, 0.91), t);
        const jpg = Buffer.from(b64, "base64");
        if (!ff.stdin.write(jpg)) {
          await new Promise((r) => ff.stdin.once("drain", r));
        }
        if (f % Math.max(1, Math.floor(totalFrames / 25)) === 0 || f === totalFrames - 1) {
          const pct = 42 + Math.round((f / totalFrames) * 55);
          report("render", pct, `[${encInfo.label}] Khung hình ${f + 1}/${totalFrames} (${Math.round((f / totalFrames) * 100)}%)...`);
        }
      }
      ff.stdin.end();
      await ffDone;
      await vCtx.close();
    } finally {
      await browser.close();
      await srv.close();
    }

    report("done", 100, `Hoàn tất xuất video MP4 [${encInfo.label}] và Thumbnail!`);
    return {
      ok: true,
      engineUsed: ttsResult.engine,
      videoEncoder: encInfo.codec,
      videoEncoderLabel: encInfo.label,
      duration: Number(totalDuration.toFixed(2)),
      fps,
      outMp4: absMp4,
      outThumb: absThumb,
      outSrt: absSrt,
      syncedScenes: workProject.scenes.map((s, i) => ({ index: i, duration: s.duration })),
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// CLI execution entrypoint
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("--help")) {
    console.log("Usage: node cli.mjs <project.json> --out <output.mp4> [--thumb <thumb.png>] [--fps 30] [--engine vieneu|edge] [--voice <id>]");
    process.exit(0);
  }
  const getOpt = (flag, fallback = null) => {
    const idx = args.indexOf(flag);
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
  };
  const projectPath = path.resolve(args[0]);
  const project = JSON.parse(fs.readFileSync(projectPath, "utf-8"));
  const outMp4 = getOpt("--out", path.join(STUDIO_ROOT, "output", `${path.basename(projectPath, ".json")}.mp4`));
  const outThumb = getOpt("--thumb", outMp4.replace(/\.mp4$/i, "-thumb.png"));
  const fps = Number(getOpt("--fps", "30"));
  const engine = getOpt("--engine", null);
  const voice = getOpt("--voice", null);

  renderSurvivalVideo({
    project,
    outMp4,
    outThumb,
    fps,
    ttsEngine: engine,
    ttsVoice: voice,
    onProgress: ({ stage, pct, message }) => console.error(`[${pct}%][${stage}] ${message}`),
  })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error("Render error:", err);
      process.exit(1);
    });
}
