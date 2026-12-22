/**
 * Portable Full-Bleed No-Template-Box Creative Thumbnail Composer & Painting Embedder (v1.1.0 — VN + JP Fonts).
 *
 * Usage:
 *   node compose_fullbleed_thumbs.mjs --manifest path/to/thumbs.json
 *
 * Manifest JSON fields per item:
 *   - lang: "vi" (default) | "ja"
 *   - theme: "ceo_sunset" | "emerald_gold" | "sapphire_star" | "ancient_aqua" | "sunny_sticker" | "jp_sukatto_gold" | "jp_sakura_roudoku"
 *   - projectPath, releaseDir, artPath, customBgId, openFx, closeFx
 *   - eyebrow, line1, line2, subtitle, brand, cx, cy, maxW
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const sIdx = args.indexOf("--studio-dir");
const studioDir = (sIdx !== -1 && args[sIdx + 1]) ? args[sIdx + 1] : path.resolve(__dirname, "..", "..", "..", "studio");
const STUDIO_PKG = path.join(studioDir, "package.json");
const require = createRequire(STUDIO_PKG);
const { chromium } = require("playwright-core");

const mIdx = args.indexOf("--manifest");
if (mIdx === -1 || !args[mIdx + 1]) {
  console.error("Usage: node compose_fullbleed_thumbs.mjs --manifest <manifest.json>");
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(args[mIdx + 1], "utf-8"));

const THEMES = {
  ceo_sunset: {
    haloInner: "rgba(42, 10, 24, 0.72)", haloMid: "rgba(68, 18, 36, 0.34)",
    stroke: "rgba(56, 8, 24, 0.95)", eyebrow: "#fef08a", line1: "#ffffff",
    g2: ["#fffbeb", "#fde047", "#f97316"], sub: "#ffe4e6", brand: "#fde68a",
    spark1: "#fef08a", spark2: "#fda4af",
  },
  emerald_gold: {
    haloInner: "rgba(6, 44, 38, 0.74)", haloMid: "rgba(12, 62, 54, 0.36)",
    stroke: "rgba(4, 42, 36, 0.96)", eyebrow: "#a7f3d0", line1: "#ffffff",
    g2: ["#fefce8", "#fde047", "#eab308"], sub: "#f3e8ff", brand: "#fef08a",
    spark1: "#fef08a", spark2: "#a7f3d0",
  },
  sapphire_star: {
    haloInner: "rgba(10, 16, 52, 0.72)", haloMid: "rgba(18, 24, 72, 0.34)",
    stroke: "rgba(8, 14, 46, 0.96)", eyebrow: "#bae6fd", line1: "#e0f2fe",
    g2: ["#fffbeb", "#fde68a", "#f59e0b"], sub: "#e0e7ff", brand: "#fde68a",
    spark1: "#e0f2fe", spark2: "#fde68a",
  },
  ancient_aqua: {
    haloInner: "rgba(7, 16, 36, 0.72)", haloMid: "rgba(10, 26, 52, 0.34)",
    stroke: "rgba(8, 24, 46, 0.94)", eyebrow: "#fde68a", line1: "#cffafe",
    g2: ["#fffbeb", "#fde68a", "#f59e0b"], sub: "#fef9c3", brand: "#fde68a",
    spark1: "#fef08a", spark2: "#bae6fd",
  },
  sunny_sticker: {
    haloInner: "rgba(74, 24, 34, 0.62)", haloMid: "rgba(92, 34, 28, 0.28)",
    stroke: "#4a1912", eyebrow: "#fef9c3", line1: "#fde047",
    g2: ["#fda4af", "#fb7185", "#e11d48"], sub: "#ffffff", brand: "#fde68a",
    spark1: "#fef08a", spark2: "#fda4af", sticker: true,
  },
  // High-CTR Japanese Sukatto (スカッと) crimson & molten gold
  jp_sukatto_gold: {
    haloInner: "rgba(38, 8, 22, 0.78)", haloMid: "rgba(62, 12, 32, 0.38)",
    stroke: "rgba(42, 4, 16, 0.98)", eyebrow: "#fde047", line1: "#ffffff",
    g2: ["#fffbeb", "#fde047", "#ef4444"], sub: "#ffe4e6", brand: "#fde68a",
    spark1: "#fef08a", spark2: "#fb7185",
  },
  // Soft Japanese Roudoku / Healing (朗読・寝落ち) sakura & moonlight cream
  jp_sakura_roudoku: {
    haloInner: "rgba(24, 18, 48, 0.70)", haloMid: "rgba(44, 26, 68, 0.32)",
    stroke: "rgba(26, 14, 46, 0.95)", eyebrow: "#fbcfe8", line1: "#ffffff",
    g2: ["#fff1f2", "#fbcfe8", "#f472b6"], sub: "#fef3c7", brand: "#fde68a",
    spark1: "#fbcfe8", spark2: "#fef08a", softJp: true,
  },
};

// 1. Copy anh-goc.png & embed painting into opening/closing scenes
const loaded = [];
for (const item of manifest) {
  if (!fs.existsSync(item.artPath)) throw new Error("Missing painting: " + item.artPath);
  fs.mkdirSync(item.releaseDir, { recursive: true });
  fs.copyFileSync(item.artPath, path.join(item.releaseDir, "anh-goc.png"));
  const ext = path.extname(item.artPath).toLowerCase() === ".jpg" ? "jpeg" : "png";
  const dataUrl = `data:image/${ext};base64,${fs.readFileSync(item.artPath).toString("base64")}`;

  if (item.projectPath && fs.existsSync(item.projectPath)) {
    const proj = JSON.parse(fs.readFileSync(item.projectPath, "utf-8"));
    const bgId = item.customBgId || "custom_art_cover";
    proj.customBackgrounds = proj.customBackgrounds || {};
    proj.customBackgrounds[bgId] = { id: bgId, name: bgId, dataUrl };
    if (proj.scenes && proj.scenes.length >= 1) {
      // Keep scenes[0] dynamically animated for strong 00:00 viewer retention!
      // Embed the clean cover painting ONLY on the final closing scene (unless embedOpening: true is explicitly requested).
      if (item.embedOpening === true && proj.scenes.length >= 2) {
        proj.scenes[0].background = bgId;
        proj.scenes[0].actors = [];
        if (item.openFx) proj.scenes[0].fx = item.openFx;
        proj.scenes[0].camera = { zoomStart: 1.0, zoomEnd: 1.07, panXStart: -12, panXEnd: 14, panYStart: 0, panYEnd: -8, shake: 0 };
      }

      const last = proj.scenes[proj.scenes.length - 1];
      last.background = bgId;
      last.actors = [];
      if (item.closeFx) last.fx = item.closeFx;
      last.camera = { zoomStart: 1.07, zoomEnd: 1.0, panXStart: 12, panXEnd: -12, panYStart: -6, panYEnd: 4, shake: 0 };
    }
    fs.writeFileSync(item.projectPath, JSON.stringify(proj, null, 2), "utf-8");
  }
  loaded.push({ item, dataUrl });
}

// 2. Render full-bleed thumbnails via Playwright with BOTH Vietnamese & Japanese Google Fonts
const launchOpts = { headless: true, args: ["--no-sandbox", "--disable-gpu-sandbox"] };
if (process.platform === "win32") launchOpts.channel = "msedge";
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

await page.setContent(`<!doctype html>
<html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Dancing+Script:wght@700&family=Klee+One:wght@600&family=Lora:ital,wght@0,600;0,700;1,600;1,700&family=Mali:ital,wght@0,700;1,700&family=Noto+Serif+JP:wght@700;900&family=Playfair+Display:ital,wght@0,700;0,800;0,900;1,700;1,800&family=Shippori+Mincho:wght@700;800&family=Zen+Maru+Gothic:wght@700;900&display=swap" rel="stylesheet">
<style>body{margin:0;background:#000;overflow:hidden;}</style></head>
<body><canvas id="c" width="1280" height="720"></canvas></body></html>`, { waitUntil: "networkidle" });

await page.evaluate(async () => {
  const sampleVi = "ÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴ Màn Thầu Radio";
  const sampleJa = "スカッと逆転劇離婚社長復讐朗読寝落ちお嬢様感動修羅場ざまぁ物語";
  await Promise.all([
    document.fonts.load('900 76px "Playfair Display"', sampleVi),
    document.fonts.load('700 48px "Dancing Script"', sampleVi),
    document.fonts.load('italic 700 38px "Lora"', sampleVi),
    document.fonts.load('800 72px "Baloo 2"', sampleVi),
    document.fonts.load('700 36px "Mali"', sampleVi),
    document.fonts.load('900 76px "Noto Serif JP"', sampleJa),
    document.fonts.load('800 72px "Shippori Mincho"', sampleJa),
    document.fonts.load('900 68px "Zen Maru Gothic"', sampleJa),
    document.fonts.load('600 38px "Klee One"', sampleJa),
  ]);
  await document.fonts.ready;
});

for (const { item, dataUrl } of loaded) {
  const isJa = item.lang === "ja";
  const theme = THEMES[item.theme] || (isJa ? THEMES.jp_sukatto_gold : THEMES.ceo_sunset);
  await page.evaluate(async ({ item, dataUrl, theme, isJa }) => {
    const canvas = document.getElementById("c");
    const ctx = canvas.getContext("2d");
    const W = 1280, H = 720;
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });

    ctx.clearRect(0, 0, W, H);
    const sc = Math.max(W / img.width, H / img.height);
    ctx.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc);

    const resetShadow = () => { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; };
    const fitText = (text, family, weight, startSize, maxW, italic = false) => {
      let sz = startSize;
      while (sz > 18) {
        ctx.font = `${italic ? "italic " : ""}${weight} ${sz}px "${family}", serif`;
        if (ctx.measureText(text).width <= maxW) break;
        sz -= 2;
      }
      return sz;
    };
    const drawSparkle = (x, y, r, color) => {
      ctx.save();
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      ctx.restore(); resetShadow();
    };

    const cx = item.cx || 975;
    const cy = item.cy || 345;
    const maxW = item.maxW || 515;

    // Soft atmospheric halo behind letters only (zero rectangular box)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.68);
    const gHalo = ctx.createRadialGradient(0, 0, 12, 0, 0, 330);
    gHalo.addColorStop(0, theme.haloInner);
    gHalo.addColorStop(0.58, theme.haloMid);
    gHalo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gHalo;
    ctx.beginPath(); ctx.arc(0, 0, 330, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    if (theme.sticker) ctx.rotate(-0.04);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    const famMain = isJa
      ? (theme.softJp || theme.sticker ? "Zen Maru Gothic" : "Noto Serif JP")
      : (theme.sticker ? "Baloo 2" : "Playfair Display");
    const famEyebrow = isJa
      ? (theme.softJp ? "Klee One" : "Shippori Mincho")
      : (theme.sticker ? "Mali" : "Dancing Script");
    const famSub = isJa
      ? "Shippori Mincho"
      : (theme.sticker ? "Baloo 2" : "Lora");

    if (item.eyebrow) {
      const sz = fitText(item.eyebrow, famEyebrow, isJa ? "700" : "700", isJa ? 34 : (theme.sticker ? 30 : 40), maxW - 15, !isJa && theme.sticker);
      ctx.font = `${!isJa && theme.sticker ? "italic " : ""}700 ${sz}px "${famEyebrow}", serif`;
      ctx.lineWidth = 6; ctx.strokeStyle = theme.stroke;
      ctx.strokeText(item.eyebrow, 0, -155);
      ctx.fillStyle = theme.eyebrow;
      ctx.fillText(item.eyebrow, 0, -155);
    }

    const l1Sz = fitText(item.line1, famMain, isJa ? "900" : (theme.sticker ? "800" : "900"), 72, maxW);
    ctx.font = `${isJa ? "900" : (theme.sticker ? "800" : "900")} ${l1Sz}px "${famMain}", serif`;
    ctx.lineWidth = 11; ctx.strokeStyle = theme.stroke;
    ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    ctx.strokeText(item.line1, 0, -68);
    ctx.fillStyle = theme.line1;
    ctx.fillText(item.line1, 0, -68);
    resetShadow();

    const l2Sz = fitText(item.line2, famMain, isJa ? "900" : (theme.sticker ? "800" : "900"), 84, maxW);
    ctx.font = `${isJa ? "900" : (theme.sticker ? "800" : "900")} ${l2Sz}px "${famMain}", serif`;
    ctx.lineWidth = 12; ctx.strokeStyle = theme.stroke;
    ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 20;
    ctx.strokeText(item.line2, 0, 20);
    const g2 = ctx.createLinearGradient(0, -24, 0, 66);
    g2.addColorStop(0, theme.g2[0]); g2.addColorStop(0.52, theme.g2[1]); g2.addColorStop(1, theme.g2[2]);
    ctx.fillStyle = g2;
    ctx.fillText(item.line2, 0, 20);
    resetShadow();

    if (item.subtitle) {
      const sSz = fitText(item.subtitle, famSub, "700", isJa ? 30 : 33, maxW, !isJa && !theme.sticker);
      ctx.font = `${!isJa && !theme.sticker ? "italic " : ""}700 ${sSz}px "${famSub}", serif`;
      ctx.lineWidth = 7; ctx.strokeStyle = theme.stroke;
      ctx.strokeText(item.subtitle, 0, 96);
      ctx.fillStyle = theme.sub;
      ctx.fillText(item.subtitle, 0, 96);
    }

    const brandText = `✦ ${item.brand || (isJa ? "スカッと朗読劇場" : "Màn Thầu Radio")} ✦`;
    ctx.font = `700 24px "${isJa ? "Shippori Mincho" : "Lora"}", serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = theme.stroke;
    ctx.strokeText(brandText, 0, 150);
    ctx.fillStyle = theme.brand;
    ctx.fillText(brandText, 0, 150);
    ctx.restore();

    drawSparkle(cx - maxW * 0.44, cy - 95, 8, theme.spark1);
    drawSparkle(cx + maxW * 0.46, cy + 35, 8, theme.spark2);
  }, { item, dataUrl, theme, isJa });

  const outThumb = path.join(item.releaseDir, "thumbnail.png");
  fs.writeFileSync(outThumb, await page.locator("#c").screenshot({ type: "png" }));
  console.log("WROTE THUMB:", outThumb);
}

await browser.close();
console.log("ALL_THUMBS_DONE");
