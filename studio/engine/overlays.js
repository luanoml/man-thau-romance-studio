/**
 * survival-studio · engine/overlays.js
 * Storytelling Overlays matching 2D Survival Animation format:
 * - Character intro pills (Name + Role subtitle)
 * - Day transition banners ("NGÀY 1", "NGÀY 4", "NGÀY 30")
 * - Bold stroked survival rule headers ("THANG MÁY ĐÃ TẮT", "MUỐN SỐNG THÌ PHẢI IM LẶNG")
 * - Rationing / Supply vector infographics ("12 NGỤM / CHAI", "3 CHAI = 36 NGỤM")
 * - Ending A / B viewer poll cards + CTA banner
 * - Optional clean dialogue caption bar
 */

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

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

/**
 * Floating character intro badge above a character's head.
 */
export function drawCharacterPill(ctx, { x, y, name, role, color = "#0f766e", localT = 0, duration = 4, romance = false }) {
  const inA = easeOutCubic(localT / 0.35);
  const outA = easeOutCubic((duration - localT) / 0.35);
  const alpha = clamp01(Math.min(inA, outA));
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const dy = (1 - inA) * 18;
  ctx.translate(x, y + dy);

  ctx.font = romance ? "800 30px 'Georgia', 'Segoe UI', serif" : "900 32px 'Segoe UI', system-ui, sans-serif";
  const nameW = ctx.measureText(name).width;
  ctx.font = "600 21px 'Segoe UI', system-ui, sans-serif";
  const roleW = role ? ctx.measureText(role).width : 0;

  const boxW = Math.max(nameW, roleW) + 58;
  const boxH = role ? 90 : 56;

  // Pill card
  ctx.fillStyle = romance ? "rgba(31, 16, 36, 0.84)" : "rgba(15, 23, 42, 0.88)";
  ctx.strokeStyle = romance ? "#f9a8d4" : color;
  ctx.lineWidth = romance ? 2.5 : 4;
  drawRoundedRect(ctx, -boxW / 2, -boxH, boxW, boxH, romance ? 24 : 18);
  ctx.fill();
  ctx.stroke();

  // Accent top pill bar
  ctx.fillStyle = romance ? "#f472b6" : color;
  drawRoundedRect(ctx, -boxW / 2 + 18, -boxH + 7, boxW - 36, romance ? 4 : 6, 3);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = romance ? "#fff1f2" : "#ffffff";
  ctx.font = romance ? "800 30px 'Georgia', 'Segoe UI', serif" : "900 32px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(name, 0, role ? -boxH + 37 : -boxH / 2 + 2);

  if (role) {
    ctx.fillStyle = romance ? "#fbcfe8" : "#cbd5e1";
    ctx.font = "600 20px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(role, 0, -boxH + 68);
  }
  ctx.restore();
}

/**
 * Centered semi-transparent dark day transition banner ("NGÀY 4", "CHƯƠNG 1").
 */
export function drawDayBanner(ctx, { title, subtitle = "", localT = 0, duration = 3.5, romance = false }) {
  const inA = easeOutCubic(localT / 0.45);
  const outA = easeOutCubic((duration - localT) / 0.45);
  const alpha = clamp01(Math.min(inA, outA));
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const W = 1920;
  const centerY = 510;
  const bandH = subtitle ? 200 : 142;

  if (romance) {
    const romCenterY = 275;
    const romBandH = subtitle ? 168 : 122;
    const bg = ctx.createLinearGradient(0, romCenterY - romBandH / 2, W, romCenterY + romBandH / 2);
    bg.addColorStop(0, "rgba(26, 11, 31, 0.12)");
    bg.addColorStop(0.2, "rgba(26, 11, 31, 0.86)");
    bg.addColorStop(0.8, "rgba(26, 11, 31, 0.86)");
    bg.addColorStop(1, "rgba(26, 11, 31, 0.12)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, romCenterY - romBandH / 2, W, romBandH);

    // Delicate rose-gold hairlines
    const lineG = ctx.createLinearGradient(260, 0, W - 260, 0);
    lineG.addColorStop(0, "rgba(249, 168, 212, 0)");
    lineG.addColorStop(0.5, "rgba(253, 224, 71, 0.92)");
    lineG.addColorStop(1, "rgba(249, 168, 212, 0)");
    ctx.fillStyle = lineG;
    ctx.fillRect(260, romCenterY - romBandH / 2 + 7, W - 520, 2.5);
    ctx.fillRect(260, romCenterY + romBandH / 2 - 9, W - 520, 2.5);

    const scale = 0.95 + inA * 0.05;
    ctx.translate(W / 2, romCenterY);
    ctx.scale(scale, scale);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(244, 114, 182, 0.45)";
    ctx.shadowBlur = 18;
    let romFont = 62;
    const fullTitle = `✦  ${title.toUpperCase()}  ✦`;
    ctx.font = `800 ${romFont}px 'Georgia', 'Segoe UI', serif`;
    while (ctx.measureText(fullTitle).width > 1640 && romFont > 36) {
      romFont -= 2;
      ctx.font = `800 ${romFont}px 'Georgia', 'Segoe UI', serif`;
    }
    ctx.fillStyle = "#fff1f2";
    const yTitle = subtitle ? -22 : 4;
    ctx.fillText(fullTitle, 0, yTitle);

    if (subtitle) {
      ctx.shadowBlur = 8;
      ctx.font = "italic 600 30px 'Georgia', 'Segoe UI', serif";
      ctx.fillStyle = "#fde68a";
      ctx.fillText(subtitle, 0, 38);
    }
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(6, 9, 15, 0.82)";
  ctx.fillRect(0, centerY - bandH / 2, W, bandH);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, centerY - bandH / 2, W, 5);
  ctx.fillRect(0, centerY + bandH / 2 - 5, W, 5);

  const scale = 0.94 + inA * 0.06;
  ctx.translate(W / 2, centerY);
  ctx.scale(scale, scale);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 76px 'Segoe UI', system-ui, sans-serif";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#000000";
  ctx.fillStyle = "#ffffff";
  const yTitle = subtitle ? -22 : 4;
  ctx.strokeText(title.toUpperCase(), 0, yTitle);
  ctx.fillText(title.toUpperCase(), 0, yTitle);

  if (subtitle) {
    ctx.font = "700 32px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(subtitle, 0, 44);
  }
  ctx.restore();
}

/**
 * Signature bold white uppercase rule banner / Romance poetic top title.
 */
export function drawRuleHeader(ctx, { text, accent = "#ffffff", localT = 0, romance = false }) {
  if (!text) return;
  const pop = easeOutCubic(localT / 0.3);
  const upper = text.toUpperCase();

  ctx.save();
  ctx.globalAlpha = clamp01(pop);

  // Subtle top scrim so header text NEVER clashes visually with background
  const scrim = ctx.createLinearGradient(0, 0, 0, 175);
  scrim.addColorStop(0, romance ? "rgba(24, 10, 30, 0.82)" : "rgba(4, 7, 13, 0.88)");
  scrim.addColorStop(0.7, romance ? "rgba(24, 10, 30, 0.42)" : "rgba(4, 7, 13, 0.56)");
  scrim.addColorStop(1, "rgba(4, 7, 13, 0)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 1920, 175);

  ctx.translate(960, 88 + (1 - pop) * -14);

  if (romance) {
    let fontSize = 52;
    ctx.font = `700 ${fontSize}px 'Georgia', 'Segoe UI', serif`;
    while (ctx.measureText(text).width > 1680 && fontSize > 32) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px 'Georgia', 'Segoe UI', serif`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(18, 6, 24, 0.88)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = accent === "#ffffff" ? "#fff1f2" : accent;
    ctx.fillText(text, 0, 0);
    // Delicate rose-gold underline
    const tw = Math.min(540, ctx.measureText(text).width * 0.6);
    ctx.fillStyle = "rgba(249, 168, 212, 0.72)";
    ctx.fillRect(-tw / 2, fontSize * 0.56, tw, 2.5);
    ctx.restore();
    return;
  }

  let fontSize = 62;
  ctx.font = `900 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;
  while (ctx.measureText(upper).width > 1680 && fontSize > 38) {
    fontSize -= 3;
    ctx.font = `900 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 13;
  ctx.strokeStyle = "#07090d";
  ctx.fillStyle = accent;

  ctx.strokeText(upper, 0, 0);
  ctx.fillText(upper, 0, 0);
  ctx.restore();
}

/**
 * Clean vector rationing / survival math infographic overlay.
 * items: [{ icon: 'water'|'food'|'battery'|'medkit'|'clock', count: 3, headline: '3 CHAI NƯỚC', detail: '36 NGỤM = 9 NGÀY' }]
 */
export function drawInfographic(ctx, { title = "", items = [], footer = "", localT = 0 }) {
  const W = 1920;
  ctx.save();

  if (title) {
    drawRuleHeader(ctx, { text: title, accent: "#fbbf24", localT });
  }

  const count = items.length || 1;
  const cardW = Math.min(480, Math.floor((W - 220 - (count - 1) * 44) / count));
  const cardH = 440;
  const totalW = count * cardW + (count - 1) * 44;
  const startX = (W - totalW) / 2;
  const cardY = 270;

  items.forEach((item, idx) => {
    const enter = easeOutCubic((localT - idx * 0.45) / 0.45);
    if (enter <= 0.01) return;

    const cx = startX + idx * (cardW + 44);
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(cx, cardY + (1 - enter) * 32);

    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = item.color || "#38bdf8";
    ctx.lineWidth = 4.5;
    drawRoundedRect(ctx, 0, 0, cardW, cardH, 24);
    ctx.fill();
    ctx.stroke();

    // Vector icon group in top half
    drawSupplyIcons(ctx, item.icon || "water", item.count || 3, cardW / 2, 140, item.color || "#38bdf8");

    // Headline
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 42px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(item.headline || "", cardW / 2, 295);

    // Sub detail
    ctx.font = "700 30px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = item.color || "#38bdf8";
    ctx.fillText(item.detail || "", cardW / 2, 360);

    ctx.restore();
  });

  if (footer) {
    const fEnter = easeOutCubic((localT - items.length * 0.45) / 0.4);
    const fText = footer.toUpperCase();
    ctx.save();
    ctx.globalAlpha = clamp01(fEnter);
    let fSize = 40;
    ctx.font = `900 ${fSize}px 'Segoe UI', system-ui, sans-serif`;
    while (ctx.measureText(fText).width > 1520 && fSize > 26) {
      fSize -= 2;
      ctx.font = `900 ${fSize}px 'Segoe UI', system-ui, sans-serif`;
    }
    const fW = Math.min(1640, Math.max(960, ctx.measureText(fText).width + 110));
    const fX = (W - fW) / 2;
    ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, fX, 775, fW, 96, 18);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fef08a";
    ctx.fillText(fText, 960, 823);
    ctx.restore();
  }

  ctx.restore();
}

function drawSupplyIcons(ctx, icon, count, cx, cy, color) {
  const n = Math.max(1, Math.min(5, count));
  const gap = 76;
  const startX = cx - ((n - 1) * gap) / 2;

  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#090b10";

  for (let i = 0; i < n; i++) {
    const x = startX + i * gap;
    ctx.save();
    ctx.translate(x, cy);
    if (icon === "water") {
      ctx.fillStyle = color;
      drawRoundedRect(ctx, -20, -44, 40, 96, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(-16, -6, 32, 26);
      ctx.strokeRect(-16, -6, 32, 26);
      ctx.fillStyle = "#f8fafc";
      drawRoundedRect(ctx, -11, -58, 22, 14, 3);
      ctx.fill();
      ctx.stroke();
    } else if (icon === "food") {
      ctx.fillStyle = color;
      drawRoundedRect(ctx, -26, -34, 52, 74, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-26, -12, 52, 28);
      ctx.strokeRect(-26, -12, 52, 28);
    } else if (icon === "battery") {
      ctx.fillStyle = "#334155";
      drawRoundedRect(ctx, -24, -42, 48, 88, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-10, -52, 20, 10);
      ctx.fillStyle = color;
      ctx.fillRect(-16, 4, 32, 34);
    } else if (icon === "medkit") {
      ctx.fillStyle = "#f8fafc";
      drawRoundedRect(ctx, -34, -30, 68, 62, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-8, -18, 16, 38);
      ctx.fillRect(-19, -7, 38, 16);
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -18);
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 6);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Ending interactive A / B viewer choice cards + Comment CTA banner.
 */
export function drawABPoll(ctx, poll, localT = 0) {
  if (!poll) return;
  const enterA = easeOutCubic(localT / 0.45);
  const enterB = easeOutCubic((localT - 0.35) / 0.45);
  const enterCta = easeOutCubic((localT - 0.7) / 0.45);

  const cards = [
    { x: 140, enter: enterA, key: "A", bg: "rgba(185, 28, 28, 0.92)", border: "#fca5a5", data: poll.optionA },
    { x: 1020, enter: enterB, key: "B", bg: "rgba(29, 78, 216, 0.92)", border: "#93c5fd", data: poll.optionB },
  ];

  cards.forEach((c) => {
    if (!c.data || c.enter <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = c.enter;
    ctx.translate(c.x, 155 + (1 - c.enter) * 40);

    ctx.fillStyle = c.bg;
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 7;
    drawRoundedRect(ctx, 0, 0, 760, 290, 26);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = c.border;
    ctx.lineWidth = 3.5;
    drawRoundedRect(ctx, 10, 10, 740, 270, 20);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "900 46px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`${c.key} • ${(c.data.title || "").toUpperCase()}`, 38, 72);

    ctx.font = "700 32px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#fef9c3";
    (c.data.points || []).slice(0, 2).forEach((pt, pi) => {
      ctx.fillText(`• ${pt}`, 44, 152 + pi * 56);
    });
    ctx.restore();
  });

  if (enterCta > 0.01) {
    ctx.save();
    ctx.globalAlpha = enterCta;
    const ctaText = (poll.cta || "VIẾT A HOẶC B VÀO BÌNH LUẬN").toUpperCase();
    ctx.fillStyle = "rgba(9, 11, 16, 0.9)";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 410, 920, 1100, 96, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 44px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#facc15";
    ctx.fillText(ctaText, 960, 968);
    ctx.restore();
  }
}

/**
 * Optional bottom dialogue caption (clean, toggleable).
 */
export function drawCaptionBar(ctx, text) {
  if (!text) return;
  ctx.save();
  ctx.font = "700 34px 'Segoe UI', system-ui, sans-serif";
  const maxW = 1480;
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const visibleLines = lines.slice(-2);
  const boxH = visibleLines.length * 46 + 26;
  const boxW = Math.min(maxW + 64, Math.max(...visibleLines.map((l) => ctx.measureText(l).width)) + 72);
  const bx = 960 - boxW / 2;
  const by = 1030 - boxH;

  ctx.fillStyle = "rgba(8, 11, 17, 0.78)";
  drawRoundedRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  visibleLines.forEach((ln, i) => {
    ctx.fillText(ln, 960, by + 34 + i * 46);
  });
  ctx.restore();
}
