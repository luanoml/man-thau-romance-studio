/**
 * Authentic ほわきゅん恋まんが 3-Panel Split Manga Thumbnail Composer (JP + VN).
 *
 * Layout (1280x720):
 *  - Left 44% (0..560): Large hero anime CG panel + 1-2 manga speech bubbles
 *  - Center Vertical Yellow Banner (560..735, #FFE600):
 *      - JP: 2 columns of bold vertical Gothic text (Red #E60012 + Deep Blue #0038A8) with crisp white outline
 *      - VN: Clean vertical/ribbon high-CTR hook banner adapted for Vietnamese
 *  - Right 43% (735..1280): 2 stacked comic panels (top conflict + bottom shock/payoff) with black gutters + bubbles
 *
 * Usage:
 *   node compose_manga_thumb.mjs --manifest <thumb_manifest.json>
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_PKG = [
  process.env.MANGA_STUDIO_PKG,
  path.resolve(__dirname, "..", "studio", "package.json"),
  path.resolve(__dirname, "..", "survival-studio", "package.json"),
  path.resolve(__dirname, "package.json"),
].find((p) => p && fs.existsSync(p)) || path.resolve(__dirname, "..", "studio", "package.json");
const require = createRequire(STUDIO_PKG);
const { chromium } = require("playwright-core");

const mIdx = process.argv.indexOf("--manifest");
if (mIdx === -1 || !process.argv[mIdx + 1]) {
  console.error("Usage: node compose_manga_thumb.mjs --manifest <thumbs.json>");
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(process.argv[mIdx + 1], "utf-8"));

function toDataUrl(filePath) {
  if (!fs.existsSync(filePath)) throw new Error("Missing thumb panel image: " + filePath);
  const ext = path.extname(filePath).toLowerCase() === ".png" ? "png" : "jpeg";
  return `data:image/${ext};base64,${fs.readFileSync(filePath).toString("base64")}`;
}

const launchOpts = { headless: true, args: ["--no-sandbox", "--disable-gpu-sandbox"] };
if (process.platform === "win32") launchOpts.channel = "msedge";
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&family=Montserrat:wght@800;900&family=Noto+Sans+JP:wght@700;900&family=Zen+Kaku+Gothic+New:wght@700;900&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px; height: 720px; overflow: hidden; background: #000; position: relative;
  }
  .panel {
    position: absolute; overflow: hidden; border: 4px solid #181418; background: #111;
  }
  .panel img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  #p-left { left: 0; top: 0; width: 572px; height: 720px; }
  #p-tr   { left: 728px; top: 0; width: 552px; height: 362px; }
  #p-br   { left: 728px; top: 358px; width: 552px; height: 362px; }

  /* Signature bright yellow vertical center banner (#FFE600) */
  #banner-ja {
    position: absolute;
    left: 562px; top: 0; width: 174px; height: 720px;
    background: linear-gradient(180deg, #fff04d 0%, #ffe100 50%, #ffd500 100%);
    border-left: 4px solid #181418;
    border-right: 4px solid #181418;
    display: flex;
    flex-direction: row-reverse; /* Column 1 on right, Column 2 on left (natural Japanese vertical reading!) */
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 18px 6px;
    z-index: 10;
  }
  .banner-col {
    writing-mode: vertical-rl;
    text-orientation: upright;
    font-family: "Zen Kaku Gothic New", "Noto Sans JP", sans-serif;
    font-weight: 900;
    line-height: 1.04;
    letter-spacing: -0.02em;
    white-space: nowrap;
    text-align: center;
    /* Crisp thick white manga outline */
    paint-order: stroke fill;
    -webkit-text-stroke: 8px #ffffff;
    filter: drop-shadow(0 2px 3px rgba(0,0,0,0.28));
  }
  .col-red  { color: #e60012; }
  .col-blue { color: #00359e; }

  /* Vietnamese mode banner (top-center or center ribbon) */
  #banner-vi {
    display: none;
    position: absolute;
    left: 24px; right: 24px; bottom: 20px;
    background: linear-gradient(90deg, #ffe600 0%, #fff14a 50%, #ffd500 100%);
    border: 4px solid #181418;
    border-radius: 14px;
    padding: 12px 24px;
    z-index: 12;
    text-align: center;
    box-shadow: 0 8px 24px rgba(0,0,0,0.45);
  }
  #banner-vi .vi-l1 {
    font-family: "Montserrat", "Baloo 2", sans-serif;
    font-weight: 900; font-size: 42px; color: #d90429;
    paint-order: stroke fill; -webkit-text-stroke: 7px #ffffff;
    line-height: 1.15;
  }
  #banner-vi .vi-l2 {
    font-family: "Montserrat", "Baloo 2", sans-serif;
    font-weight: 900; font-size: 38px; color: #023e8a;
    paint-order: stroke fill; -webkit-text-stroke: 6px #ffffff;
    line-height: 1.15;
  }

  /* Crisp white manga speech bubbles inside thumbnail panels */
  .tbubble {
    position: absolute;
    background: #ffffff;
    border: 3px solid #181418;
    border-radius: 50% / 44%;
    z-index: 15;
    box-shadow: 0 4px 14px rgba(0,0,0,0.28);
    display: flex; align-items: center; justify-content: center;
    font-weight: 900;
    color: #161416;
  }
  .tbubble.ja {
    writing-mode: vertical-rl;
    text-orientation: mixed;
    font-family: "Zen Kaku Gothic New", "Noto Sans JP", sans-serif;
    padding: 18px 14px;
    line-height: 1.18;
  }
  .tbubble.vi {
    font-family: "Baloo 2", "Montserrat", sans-serif;
    border-radius: 26px;
    padding: 10px 18px;
    line-height: 1.18;
    text-align: center;
    max-width: 240px;
  }
  .accent-pink { color: #e11d48; }
  .accent-blue { color: #1d4ed8; }
</style>
</head>
<body>
  <div id="p-left" class="panel"><img id="img-left" /></div>
  <div id="p-tr" class="panel"><img id="img-tr" /></div>
  <div id="p-br" class="panel"><img id="img-br" /></div>
  <div id="banner-ja">
    <div id="col1" class="banner-col col-red"></div>
    <div id="col2" class="banner-col col-blue"></div>
  </div>
  <div id="banner-vi">
    <div id="vi-l1" class="vi-l1"></div>
    <div id="vi-l2" class="vi-l2"></div>
  </div>
  <div id="bubbles"></div>
</body>
</html>`;

await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await Promise.all([
    document.fonts.load('900 52px "Zen Kaku Gothic New"', "離婚社長逆転結婚婚約破棄正体"),
    document.fonts.load('900 52px "Noto Sans JP"', "離婚社長逆転結婚婚約破棄正体"),
    document.fonts.load('900 42px "Montserrat"', "CHỦ TỊCH LẬT KÈO NGÔN TÌNH"),
    document.fonts.load('800 32px "Baloo 2"', "Không thể nào!"),
  ]);
  await document.fonts.ready;
});

for (const item of manifest) {
  const isJa = (item.lang || "ja") === "ja";
  const leftUrl = toDataUrl(item.leftImg);
  const trUrl = toDataUrl(item.topRightImg);
  const brUrl = toDataUrl(item.botRightImg);

  await page.evaluate(({ item, isJa, leftUrl, trUrl, brUrl }) => {
    const imgL = document.getElementById("img-left");
    const imgTR = document.getElementById("img-tr");
    const imgBR = document.getElementById("img-br");
    imgL.src = leftUrl;
    imgL.style.objectPosition = item.leftPos || "center 20%";
    imgTR.src = trUrl;
    imgTR.style.objectPosition = item.topRightPos || "center 20%";
    imgBR.src = brUrl;
    imgBR.style.objectPosition = item.botRightPos || "center 20%";

    const bJa = document.getElementById("banner-ja");
    const bVi = document.getElementById("banner-vi");

    if (isJa) {
      bJa.style.display = "flex";
      bVi.style.display = "none";
      const c1 = document.getElementById("col1");
      const c2 = document.getElementById("col2");
      c1.textContent = item.col1 || "";
      c2.textContent = item.col2 || "";

      // Auto-fit vertical columns cleanly into 675px height
      const fitCol = (el, txt) => {
        const len = Math.max(1, txt.length);
        const sz = Math.max(30, Math.min(58, Math.floor(640 / len)));
        el.style.fontSize = `${sz}px`;
      };
      fitCol(c1, item.col1 || "");
      fitCol(c2, item.col2 || "");
    } else {
      bJa.style.display = "none";
      bVi.style.display = "block";
      document.getElementById("p-left").style.width = "640px";
      document.getElementById("p-tr").style.left = "640px";
      document.getElementById("p-tr").style.width = "640px";
      document.getElementById("p-br").style.left = "640px";
      document.getElementById("p-br").style.width = "640px";
      const l1 = document.getElementById("vi-l1");
      const l2 = document.getElementById("vi-l2");
      l1.textContent = item.col1 || "";
      l2.textContent = item.col2 || "";
      const fitVi = (el, txt, base) => {
        const sz = txt.length > 42 ? Math.max(26, Math.floor(base * (42 / txt.length))) : base;
        el.style.fontSize = `${sz}px`;
      };
      fitVi(l1, item.col1 || "", 40);
      fitVi(l2, item.col2 || "", 36);
    }

    const wrap = document.getElementById("bubbles");
    wrap.innerHTML = "";
    for (const b of item.bubbles || []) {
      const el = document.createElement("div");
      el.className = `tbubble ${isJa ? "ja" : "vi"}` + (b.accent ? ` accent-${b.accent}` : "");
      el.style.left = `${b.x}px`;
      el.style.top = `${b.y}px`;
      el.style.fontSize = `${b.size || (isJa ? 26 : 22)}px`;
      el.textContent = b.text;
      wrap.appendChild(el);
    }
  }, { item, isJa, leftUrl, trUrl, brUrl });

  // Wait a tick for images to decode cleanly
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll("img")];
    await Promise.all(imgs.map((im) => im.decode().catch(() => {})));
  });

  fs.mkdirSync(path.dirname(item.outThumb), { recursive: true });
  fs.writeFileSync(item.outThumb, await page.screenshot({ type: "png" }));
  console.log("WROTE MANGA THUMB:", item.outThumb);
}

await browser.close();
console.log("ALL_MANGA_THUMBS_DONE");
