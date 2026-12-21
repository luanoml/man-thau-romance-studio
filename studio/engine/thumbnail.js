/**
 * survival-studio · engine/thumbnail.js
 * High-CTR 1280x720 YouTube Survival Thumbnail Generator.
 * Features dramatic zoomed background, channel mascot with prop, lurking zombie silhouettes,
 * bold high-contrast Vietnamese hook typography with thick outline, and optional part badge.
 */

import { DEFAULT_MASCOT, PRESET_CAST, drawCharacter, drawZombie } from "./characters.js";
import { drawRomanceCharacter } from "./characters-romance.js";
import { drawBackground } from "./backgrounds.js";
import { getCustomBackgroundImage, getCustomPropImage } from "./custom-assets.js";

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function renderThumbnail(ctx, project) {
  const W = 1280;
  const H = 720;
  const thumb = project?.thumbnail || {};
  const mascot = { ...DEFAULT_MASCOT, ...(project?.channel?.mascot || {}) };

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // 1. Scale 1920x1080 background into 1280x720 with slight dramatic zoom
  const themes = {
    danger: { rim1: "rgba(245, 158, 11, 0.42)", rim2: "rgba(239, 68, 68, 0.28)", tagBg: "#dc2626", line1: "#facc15", subBorder: "#22c55e", subText: "#4ade80" },
    toxic: { rim1: "rgba(34, 197, 94, 0.44)", rim2: "rgba(16, 185, 129, 0.22)", tagBg: "#15803d", line1: "#bef264", subBorder: "#facc15", subText: "#fef08a" },
    ice: { rim1: "rgba(56, 189, 248, 0.44)", rim2: "rgba(37, 99, 235, 0.25)", tagBg: "#1d4ed8", line1: "#7dd3fc", subBorder: "#38bdf8", subText: "#e0f2fe" },
    amber: { rim1: "rgba(251, 191, 36, 0.44)", rim2: "rgba(217, 119, 6, 0.25)", tagBg: "#b45309", line1: "#fef08a", subBorder: "#f59e0b", subText: "#fde68a" },
    romance: { rim1: "rgba(244, 114, 182, 0.46)", rim2: "rgba(225, 29, 72, 0.24)", tagBg: "#be123c", line1: "#fbcfe8", subBorder: "#f472b6", subText: "#fdf2f8" },
  };
  const pal = themes[thumb.accentTheme] || themes.danger;
  const isRomance = thumb.genre === "romance" || thumb.accentTheme === "romance" || thumb.showZombies === false;

  ctx.save();
  ctx.scale(W / 1920, H / 1080);
  const customBgImg = getCustomBackgroundImage(thumb.background, project);
  if (customBgImg) {
    ctx.drawImage(customBgImg, 0, 0, 1920, 1080);
  } else {
    drawBackground(ctx, thumb.background || "hospital_corridor", {
      t: 1.2,
      roomLabel: thumb.roomLabel || "",
      floorLabel: thumb.floorLabel || "",
    });
  }

  // Dramatic dark left gradient so big hook text pops
  const leftShadow = ctx.createLinearGradient(0, 0, 1220, 0);
  leftShadow.addColorStop(0, "rgba(4, 7, 13, 0.92)");
  leftShadow.addColorStop(0.55, "rgba(4, 7, 13, 0.58)");
  leftShadow.addColorStop(1, "rgba(4, 7, 13, 0.1)");
  ctx.fillStyle = leftShadow;
  ctx.fillRect(0, 0, 1920, 1080);

  // Glowing dramatic rim backlight behind protagonist
  const rim = ctx.createRadialGradient(1320, 560, 40, 1320, 560, 520);
  rim.addColorStop(0, pal.rim1);
  rim.addColorStop(0.5, pal.rim2);
  rim.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rim;
  ctx.fillRect(720, 0, 1200, 1080);

  if (isRomance) {
    // Romantic Manhua 2-character composition (Heroine + Male Lead, soft petals & rim glow, no zombies!)
    const partnerSpec =
      (thumb.secondActorId && (project?.cast?.[thumb.secondActorId] || PRESET_CAST[thumb.secondActorId])) ||
      Object.values(project?.cast || {})[0] ||
      null;
    if (partnerSpec) {
      drawRomanceCharacter(ctx, partnerSpec, {
        x: 1645,
        y: 1125,
        scale: 2.65,
        facing: -1,
        pose: thumb.secondPose || "idle",
        expression: thumb.secondExpression || "heartbroken",
        prop: thumb.secondProp || "none",
        customPropImg: getCustomPropImage(thumb.secondProp, project),
        t: 1.2,
      });
    }
    const heroPropId = thumb.heroProp || mascot.prop || "none";
    drawRomanceCharacter(ctx, mascot, {
      x: 1315,
      y: 1135,
      scale: 2.65,
      facing: 1,
      pose: thumb.heroPose || "idle",
      expression: thumb.heroExpression || "crying",
      prop: heroPropId,
      customPropImg: getCustomPropImage(heroPropId, project),
      flashlightOn: false,
      t: 1.2,
    });
    // Floating romantic sakura petals & warm bokeh sparkles across foreground
    for (let i = 0; i < 24; i++) {
      const px = 860 + ((i * 137) % 1040);
      const py = 60 + ((i * 93) % 960);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(i * 0.7);
      ctx.fillStyle = i % 3 === 0 ? "rgba(254, 240, 138, 0.42)" : "rgba(251, 207, 232, 0.65)";
      ctx.beginPath();
      if (i % 3 === 0) ctx.arc(0, 0, 8 + (i % 3) * 5, 0, Math.PI * 2);
      else ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Background lurking zombies on right
    drawZombie(ctx, { x: 1680, y: 920, scale: 2.0, facing: -1, silhouette: true, t: 1.1, seed: 1 });
    drawZombie(ctx, { x: 1810, y: 960, scale: 2.25, facing: -1, silhouette: false, t: 2.3, seed: 2 });

    // Oversized expressive Channel Mascot hero (positioned cleanly on right half)
    const heroPropId = thumb.heroProp || mascot.prop || "flashlight";
    drawCharacter(ctx, mascot, {
      x: 1380,
      y: 1110,
      scale: 2.65,
      facing: -1,
      pose: thumb.heroPose || "point",
      expression: thumb.heroExpression || "scared",
      prop: heroPropId,
      customPropImg: getCustomPropImage(heroPropId, project),
      flashlightOn: true,
      t: 1.2,
    });
  }

  ctx.restore();

  // 2. Bold high-CTR Hook Typography on the left (1280x720 coords, auto-fitted to maxW so hero face is never covered)
  const line1 = (thumb.line1 || "30 NGÀY KẸT").toUpperCase();
  const line2 = (thumb.line2 || "BỆNH VIỆN MA").toUpperCase();
  const topTag = (thumb.topTag || "ZOMBIE BÙNG PHÁT").toUpperCase();
  const maxTextW = 700;

  function fitFont(text, startSize, minSize = 46, family = "'Segoe UI', system-ui, sans-serif") {
    let sz = startSize;
    ctx.font = `900 ${sz}px ${family}`;
    while (ctx.measureText(text).width > maxTextW && sz > minSize) {
      sz -= 4;
      ctx.font = `900 ${sz}px ${family}`;
    }
    return sz;
  }

  // Top pill tag (auto-width)
  ctx.save();
  ctx.font = "900 30px 'Segoe UI', system-ui, sans-serif";
  const tagW = Math.min(540, Math.max(260, ctx.measureText(topTag).width + 54));
  ctx.fillStyle = pal.tagBg;
  ctx.strokeStyle = "#090b10";
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 48, 52, tagW, 58, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(topTag, 48 + tagW / 2, 82);
  ctx.restore();

  // Main 2-line hook text with heavy stroke & shadow
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  const sz1 = fitFont(line1, 104, 58);
  ctx.lineWidth = 17;
  ctx.strokeStyle = "#07090d";
  ctx.fillStyle = pal.line1;
  ctx.strokeText(line1, 48, 146);
  ctx.fillText(line1, 48, 146);

  const sz2 = fitFont(line2, 92, 52);
  ctx.fillStyle = "#ffffff";
  ctx.strokeText(line2, 48, 146 + sz1 + 24);
  ctx.fillText(line2, 48, 146 + sz1 + 24);
  ctx.restore();

  // Optional glowing countdown / warning sub-badge (auto-sized to fit cleanly)
  if (thumb.subBadge) {
    const subTxt = thumb.subBadge.toUpperCase();
    ctx.save();
    let subSz = 34;
    ctx.font = `900 ${subSz}px 'Consolas', monospace`;
    while (ctx.measureText(subTxt).width > 610 && subSz > 20) {
      subSz -= 2;
      ctx.font = `900 ${subSz}px 'Consolas', monospace`;
    }
    const subW = Math.min(670, ctx.measureText(subTxt).width + 52);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = pal.subBorder;
    ctx.lineWidth = 5;
    drawRoundedRect(ctx, 48, 430, subW, 74, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.subText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(subTxt, 48 + subW / 2, 467);
    ctx.restore();
  }

  // Bottom-left Part Pill Badge ("PHẦN 1")
  if (thumb.partBadge) {
    ctx.save();
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 52, H - 118, 250, 74, 16);
    ctx.fill();
    ctx.stroke();
    ctx.font = "900 42px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#090b10";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(thumb.partBadge.toUpperCase(), 177, H - 80);
    ctx.restore();
  }

  // Crisp subtle outer border
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);

  ctx.restore();
}
