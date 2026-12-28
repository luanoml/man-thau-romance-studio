/**
 * Portable Full-Bleed No-Template-Box Creative Thumbnail Composer (v2.0 — VN Default + JP Option).
 * Style: 100% full-bleed 16:9 anime painting (subject on LEFT/open side) + floating multi-font
 * Vietnamese/Japanese typography (Dancing Script + Playfair Display + Lora) over a soft radial
 * contrast halo — ZERO rectangular boxes or cookie-cutter templates!
 *
 * Usage:
 *   node compose_fullbleed_thumbs.mjs --manifest path/to/thumbs.json
 *
 * Manifest JSON fields per item:
 *   - lang: "vi" (default) | "ja"
 *   - theme: "ceo_sunset" | "emerald_gold" | "sapphire_star" | "ancient_aqua" | "sunny_sticker" | "autumn_warm" | "jp_sukatto_gold" | "jp_sakura_roudoku"
 *   - releaseDir, artPath, trimCornerBleed (default true for Flow panels), zoom (default 1.0), offsetX (default 0), offsetY (default 0)
 *   - eyebrow, line1, line2, subtitle, brand, cx, cy, maxW
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const sIdx = args.indexOf("--studio-dir");
const studioCandidates = [
  sIdx !== -1 && args[sIdx + 1] ? path.join(args[sIdx + 1], "package.json") : "",
  process.env.MANGA_STUDIO_PKG || "",
  path.resolve(__dirname, "..", "studio", "package.json"),
  path.resolve(__dirname, "..", "survival-studio", "package.json"),
  path.resolve(__dirname, "..", "..", "..", "studio", "package.json"),
  path.resolve(__dirname, "package.json"),
];
const STUDIO_PKG = studioCandidates.find((p) => p && fs.existsSync(p)) || path.resolve(__dirname, "..", "studio", "package.json");
const require = createRequire(STUDIO_PKG);
const { chromium } = require("playwright-core");

const mIdx = args.indexOf("--manifest");
if (mIdx === -1 || !args[mIdx + 1]) {
  console.error("Usage: node compose_fullbleed_thumbs.mjs --manifest <manifest.json>");
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(args[mIdx + 1], "utf-8").replace(/^\uFEFF/, ""));

const THEMES = {
  autumn_warm: {
    haloInner: "rgba(44, 24, 10, 0.72)", haloMid: "rgba(68, 38, 14, 0.34)",
    stroke: "rgba(38, 18, 8, 0.96)", eyebrow: "#fef08a", line1: "#fef3c7",
    g2: ["#ffffff", "#fffbeb", "#fde68a"], sub: "#fef3c7", brand: "#ffffff",
    spark1: "#fef08a", spark2: "#fed7aa",
  },
  ceo_sunset: {
    haloInner: "rgba(42, 10, 24, 0.72)", haloMid: "rgba(68, 18, 36, 0.34)",
    stroke: "rgba(56, 8, 24, 0.95)", eyebrow: "#fef08a", line1: "#ffffff",
    g2: ["#fffbeb", "#fde047", "#f97316"], sub: "#ffe4e6", brand: "#fde68a",
    spark1: "#fef08a", spark2: "#fda4af",
  },
  emerald_gold: {
    haloInner: "rgba(10, 38, 32, 0.72)", haloMid: "rgba(16, 54, 44, 0.34)",
    stroke: "rgba(8, 32, 26, 0.96)", eyebrow: "#fef08a", line1: "#ffffff",
    g2: ["#fffbeb", "#fde047", "#f59e0b"], sub: "#fef3c7", brand: "#fef08a",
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
  jp_sukatto_gold: {
    haloInner: "rgba(38, 8, 22, 0.78)", haloMid: "rgba(62, 12, 32, 0.38)",
    stroke: "rgba(42, 4, 16, 0.98)", eyebrow: "#fde047", line1: "#ffffff",
    g2: ["#fffbeb", "#fde047", "#ef4444"], sub: "#ffe4e6", brand: "#fde68a",
    spark1: "#fef08a", spark2: "#fb7185",
  },
  jp_sakura_roudoku: {
    haloInner: "rgba(24, 18, 48, 0.70)", haloMid: "rgba(44, 26, 68, 0.32)",
    stroke: "rgba(26, 14, 46, 0.95)", eyebrow: "#fbcfe8", line1: "#ffffff",
    g2: ["#fff1f2", "#fbcfe8", "#f472b6"], sub: "#fef3c7", brand: "#fde68a",
    spark1: "#fbcfe8", spark2: "#fef08a", softJp: true,
  },
};

const loaded = [];
for (const item of manifest) {
  if (!fs.existsSync(item.artPath)) throw new Error("Missing painting: " + item.artPath);
  fs.mkdirSync(item.releaseDir, { recursive: true });
  if (item.copyAnhGoc !== false) {
    fs.copyFileSync(item.artPath, path.join(item.releaseDir, "anh-goc.png"));
  }
  const ext = path.extname(item.artPath).toLowerCase() === ".jpg" ? "jpeg" : "png";
  const dataUrl = `data:image/${ext};base64,${fs.readFileSync(item.artPath).toString("base64")}`;
  loaded.push({ item, dataUrl });
}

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
  const theme = THEMES[item.theme] || (isJa ? THEMES.jp_sukatto_gold : THEMES.emerald_gold);
  await page.evaluate(async ({ item, dataUrl, theme, isJa }) => {
    const canvas = document.getElementById("c");
    const ctx = canvas.getContext("2d");
    const W = 1280, H = 720;
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });

    ctx.clearRect(0, 0, W, H);
    // Optional clean top-left 90% bleed crop (removes Flow bottom-right sparkle cleanly)
    const trim = item.trimCornerBleed !== false;
    const srcW = trim ? img.width * 0.90 : img.width;
    const srcH = trim ? img.height * 0.90 : img.height;
    const extraZoom = item.zoom || 1.0;
    const sc = Math.max(W / srcW, H / srcH) * extraZoom;
    const dw = srcW * sc;
    const dh = srcH * sc;
    const rawDx = (W - dw) / 2 + (item.offsetX || 0);
    const rawDy = (H - dh) / 2 + (item.offsetY || 0);
    // Always clamp full-bleed so zero black edges can ever appear!
    const dx = Math.min(0, Math.max(W - dw, rawDx));
    const dy = Math.min(0, Math.max(H - dh, rawDy));
    ctx.drawImage(img, 0, 0, srcW, srcH, dx, dy, dw, dh);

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

    const cx = item.cx || 955;
    const cy = item.cy || 335;
    const maxW = item.maxW || 560;

    // Soft atmospheric halo behind letters only (zero rectangular box)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.72);
    const gHalo = ctx.createRadialGradient(0, 0, 12, 0, 0, 355);
    gHalo.addColorStop(0, theme.haloInner);
    gHalo.addColorStop(0.58, theme.haloMid);
    gHalo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gHalo;
    ctx.beginPath(); ctx.arc(0, 0, 355, 0, Math.PI * 2); ctx.fill();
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
      const sz = fitText(item.eyebrow, famEyebrow, "700", isJa ? 34 : (theme.sticker ? 32 : 44), maxW - 15, !isJa && theme.sticker);
      ctx.font = `${!isJa && theme.sticker ? "italic " : ""}700 ${sz}px "${famEyebrow}", serif`;
      ctx.lineWidth = 6.5; ctx.strokeStyle = theme.stroke;
      ctx.strokeText(item.eyebrow, 0, -155);
      ctx.fillStyle = theme.eyebrow;
      ctx.fillText(item.eyebrow, 0, -155);
    }

    const l1Sz = fitText(item.line1, famMain, isJa ? "900" : (theme.sticker ? "800" : "900"), 74, maxW);
    ctx.font = `${isJa ? "900" : (theme.sticker ? "800" : "900")} ${l1Sz}px "${famMain}", serif`;
    ctx.lineWidth = 11.5; ctx.strokeStyle = theme.stroke;
    ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    ctx.strokeText(item.line1, 0, -68);
    ctx.fillStyle = theme.line1;
    ctx.fillText(item.line1, 0, -68);
    resetShadow();

    const l2Sz = fitText(item.line2, famMain, isJa ? "900" : (theme.sticker ? "800" : "900"), 88, maxW);
    ctx.font = `${isJa ? "900" : (theme.sticker ? "800" : "900")} ${l2Sz}px "${famMain}", serif`;
    ctx.lineWidth = 12.5; ctx.strokeStyle = theme.stroke;
    ctx.shadowColor = "rgba(0,0,0,0.62)"; ctx.shadowBlur = 20;
    ctx.strokeText(item.line2, 0, 22);
    const g2 = ctx.createLinearGradient(0, -24, 0, 68);
    g2.addColorStop(0, theme.g2[0]); g2.addColorStop(0.52, theme.g2[1]); g2.addColorStop(1, theme.g2[2]);
    ctx.fillStyle = g2;
    ctx.fillText(item.line2, 0, 22);
    resetShadow();

    if (item.subtitle) {
      const sSz = fitText(item.subtitle, famSub, "700", isJa ? 32 : 36, maxW, !isJa && !theme.sticker);
      ctx.font = `${!isJa && !theme.sticker ? "italic " : ""}700 ${sSz}px "${famSub}", serif`;
      ctx.lineWidth = 7.5; ctx.strokeStyle = theme.stroke;
      ctx.strokeText(item.subtitle, 0, 100);
      ctx.fillStyle = theme.sub;
      ctx.fillText(item.subtitle, 0, 100);
    }

    const brandText = `✦ ${item.brand || (isJa ? "スカッと朗読劇場" : "Màn Thầu Radio")} ✦`;
    ctx.font = `700 25px "${isJa ? "Shippori Mincho" : "Lora"}", serif`;
    ctx.lineWidth = 5.5; ctx.strokeStyle = theme.stroke;
    ctx.strokeText(brandText, 0, 155);
    ctx.fillStyle = theme.brand;
    ctx.fillText(brandText, 0, 155);
    ctx.restore();

    drawSparkle(cx - maxW * 0.44, cy - 95, 8, theme.spark1);
    drawSparkle(cx + maxW * 0.46, cy + 35, 8, theme.spark2);
  }, { item, dataUrl, theme, isJa });

  const outThumb = path.join(item.releaseDir, "thumbnail.png");
  fs.writeFileSync(outThumb, await page.locator("#c").screenshot({ type: "png" }));
  console.log("WROTE FULLBLEED THUMB:", outThumb);
}

await browser.close();
console.log("ALL_FULLBLEED_THUMBS_DONE");
