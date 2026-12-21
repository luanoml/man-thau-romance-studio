/**
 * survival-studio · engine/backgrounds.js
 * Modular 2D Architectural Cutaway & Survival Backdrops (1920x1080).
 * Dark moody palettes with crisp vector outlines, dynamic lighting, flicker & atmosphere.
 */

import { EXTRA_BACKGROUND_LIST, drawExtraBackground } from "./backgrounds-extra.js";
import { ROMANCE_BACKGROUND_LIST, drawRomanceBackground } from "./backgrounds-romance.js";

function strokeStyle(ctx, lw = 4, color = "#0d1016") {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

function drawDoor(ctx, x, y, w, h, label, color = "#4a3324") {
  ctx.save();
  strokeStyle(ctx, 4.5);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  // Inner door panel
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 14, y + 18, w - 28, h * 0.42);
  ctx.strokeRect(x + 14, y + h * 0.52, w - 28, h * 0.38);

  // Handle
  ctx.fillStyle = "#cbd5e1";
  strokeStyle(ctx, 3);
  ctx.beginPath();
  ctx.arc(x + w - 24, y + h * 0.54, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Room sign above door
  if (label) {
    const signW = Math.max(160, label.length * 16 + 36);
    const signX = x + w / 2 - signW / 2;
    const signY = y - 52;
    ctx.fillStyle = "#1e293b";
    strokeStyle(ctx, 3.5);
    ctx.fillRect(signX, signY, signW, 38);
    ctx.strokeRect(signX, signY, signW, 38);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "800 21px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, signY + 20);
  }
  ctx.restore();
}

function drawVignette(ctx, W, H, intensity = 0.58) {
  const grad = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.25, W * 0.5, H * 0.5, W * 0.68);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, `rgba(4,6,10,${intensity})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

export const BACKGROUND_LIST = [
  { id: "hospital_corridor", name: "Hành lang bệnh viện" },
  { id: "stairwell_cutaway", name: "Cầu thang bộ (Mặt cắt)" },
  { id: "library_night", name: "Phòng trực / Thư viện đêm" },
  { id: "reading_room", name: "Phòng kín / Phòng trú ẩn" },
  { id: "glass_skybridge", name: "Hành lang kính nhìn xuống sân" },
  { id: "supermarket_aisle", name: "Lối đi siêu thị tối" },
  { id: "apartment_balcony", name: "Ban công chung cư đêm" },
  { id: "dark_kitchen", name: "Phòng bếp / Cận cảnh đối thoại" },
  { id: "radio_closeup", name: "Cận cảnh Radio sóng cầu cứu" },
  { id: "road_escape", name: "Đường thoát hiểm (Xe SUV + A/B)" },
  { id: "infographic_dark", name: "Bảng phân tích / Chia lương thực" },
  ...EXTRA_BACKGROUND_LIST,
  ...ROMANCE_BACKGROUND_LIST,
];

export function drawBackground(ctx, bgId, opts = {}) {
  const W = 1920;
  const H = 1080;
  const { t = 0, roomLabel = "", floorLabel = "", radioFreq = "87.5", radioPlace = "ĐỒI THÔNG", plate = "51K-2026" } = opts;

  ctx.save();
  switch (bgId) {
    case "stairwell_cutaway":
      drawStairwell(ctx, W, H, floorLabel || "TẦNG 2", roomLabel);
      break;
    case "hospital_corridor":
      drawHospitalCorridor(ctx, W, H, t, roomLabel || "PHÒNG CẤP CỨU");
      break;
    case "library_night":
      drawLibraryNight(ctx, W, H, t, roomLabel);
      break;
    case "reading_room":
      drawReadingRoom(ctx, W, H, roomLabel || "PHÒNG TRÚ ẨN");
      break;
    case "glass_skybridge":
      drawGlassSkybridge(ctx, W, H, t);
      break;
    case "supermarket_aisle":
      drawSupermarketAisle(ctx, W, H, t);
      break;
    case "apartment_balcony":
      drawApartmentBalcony(ctx, W, H, t);
      break;
    case "dark_kitchen":
      drawDarkKitchen(ctx, W, H);
      break;
    case "radio_closeup":
      drawRadioCloseup(ctx, W, H, t, radioFreq, radioPlace);
      break;
    case "road_escape":
      drawRoadEscape(ctx, W, H, t, plate);
      break;
    case "infographic_dark":
      drawInfographicDark(ctx, W, H);
      break;
    default:
      if (!drawExtraBackground(ctx, bgId, opts) && !drawRomanceBackground(ctx, bgId, opts)) {
        drawHospitalCorridor(ctx, W, H, t, roomLabel);
      }
  }
  ctx.restore();
}

function drawStairwell(ctx, W, H, floorLabel, doorLabel) {
  // Warm-grey moody concrete wall matching signature survival stairwell look
  const wallGrad = ctx.createLinearGradient(0, 0, W, H);
  wallGrad.addColorStop(0, "#5c5a52");
  wallGrad.addColorStop(0.5, "#6b695f");
  wallGrad.addColorStop(1, "#45433d");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical structural panels
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(0, 0, 150, H);
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = 3;
  for (let x = 220; x < W; x += 360) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  // Right landing door
  drawDoor(ctx, 1690, 210, 175, 340, doorLabel || "", "#4a3322");

  // Middle landing slab
  strokeStyle(ctx, 4.5);
  ctx.fillStyle = "#8a887d";
  ctx.fillRect(980, 535, 940, 34);
  ctx.strokeRect(980, 535, 940, 34);

  // Lower left stairs ascending to middle landing
  const stepW = 76;
  const stepH = 44;
  for (let i = 0; i < 11; i++) {
    const sx = 980 - (i + 1) * stepW;
    const sy = 535 + (i + 1) * stepH;
    ctx.fillStyle = "#918f84";
    ctx.fillRect(sx, sy, stepW + 6, stepH + 6);
    ctx.strokeRect(sx, sy, stepW + 6, stepH + 6);
  }

  // Handrail lower flight
  strokeStyle(ctx, 8, "#2c2d30");
  ctx.beginPath();
  ctx.moveTo(190, 880);
  ctx.lineTo(1060, 370);
  ctx.stroke();

  // Upper flight ascending right-to-left from landing
  for (let i = 0; i < 8; i++) {
    const sx = 1620 - i * 74;
    const sy = 500 - i * 44;
    ctx.fillStyle = "#7e7c72";
    strokeStyle(ctx, 4);
    ctx.fillRect(sx, sy, 78, 36);
    ctx.strokeRect(sx, sy, 78, 36);
  }

  // Handrail upper flight
  strokeStyle(ctx, 7, "#2c2d30");
  ctx.beginPath();
  ctx.moveTo(1660, 355);
  ctx.lineTo(1050, 0);
  ctx.stroke();

  // Floor label painted on lower-right wall
  if (floorLabel) {
    ctx.save();
    ctx.font = "900 40px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#0b0d12";
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeText(floorLabel, W - 90, H - 90);
    ctx.fillText(floorLabel, W - 90, H - 90);
    ctx.restore();
  }

  drawVignette(ctx, W, H, 0.5);
}

function drawHospitalCorridor(ctx, W, H, t, roomLabel) {
  // Ceiling
  ctx.fillStyle = "#1c242c";
  ctx.fillRect(0, 0, W, 145);

  // Upper wall (muted sterile sage-grey)
  ctx.fillStyle = "#334148";
  ctx.fillRect(0, 145, W, 420);

  // Lower dado wall + stripe
  ctx.fillStyle = "#253138";
  ctx.fillRect(0, 565, W, 255);
  ctx.fillStyle = "#0f766e";
  ctx.fillRect(0, 558, W, 14);

  // Floor
  ctx.fillStyle = "#1e262c";
  ctx.fillRect(0, 820, W, 260);
  strokeStyle(ctx, 4.5);
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(W, 820);
  ctx.stroke();

  // Floor tile lines
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 820);
    ctx.lineTo(x - 70, H);
    ctx.stroke();
  }

  // Flickering ceiling fluorescent lights
  const flicker1 = Math.sin(t * 29) * Math.sin(t * 7.3) > 0.72 ? 0.25 : 0.9;
  const lamps = [380, 960, 1540];
  lamps.forEach((lx, idx) => {
    const power = idx === 1 ? flicker1 : idx === 0 ? 0.85 : 0.18;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(lx - 110, 118, 220, 22);
    ctx.fillStyle = `rgba(224, 242, 254, ${power})`;
    ctx.fillRect(lx - 98, 126, 196, 10);

    if (power > 0.25) {
      const cone = ctx.createLinearGradient(lx, 136, lx, 840);
      cone.addColorStop(0, `rgba(186, 230, 253, ${0.18 * power})`);
      cone.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 90, 136);
      ctx.lineTo(lx + 90, 136);
      ctx.lineTo(lx + 260, 840);
      ctx.lineTo(lx - 260, 840);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Hospital doors
  drawDoor(ctx, 210, 405, 195, 415, roomLabel || "PHÒNG CẤP CỨU", "#3b4c54");
  drawDoor(ctx, 1460, 405, 195, 415, "KHO THUỐC", "#3b4c54");

  // Emergency EXIT glowing green/red box
  ctx.save();
  ctx.fillStyle = "#166534";
  strokeStyle(ctx, 3);
  ctx.fillRect(880, 170, 160, 48);
  ctx.strokeRect(880, 170, 160, 48);
  ctx.fillStyle = "#86efac";
  ctx.font = "900 28px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("LỐI THOÁT", 960, 203);
  ctx.restore();

  // Overturned hospital cart silhouette on far right
  ctx.save();
  ctx.translate(1220, 770);
  ctx.rotate(-0.18);
  strokeStyle(ctx, 4);
  ctx.fillStyle = "#475569";
  ctx.fillRect(-90, -28, 180, 18);
  ctx.strokeRect(-90, -28, 180, 18);
  ctx.fillRect(-75, -10, 14, 52);
  ctx.fillRect(62, -10, 14, 52);
  ctx.restore();

  drawVignette(ctx, W, H, 0.56);
}

function drawLibraryNight(ctx, W, H, t, roomLabel) {
  // Moody olive-charcoal wall
  ctx.fillStyle = "#3f4138";
  ctx.fillRect(0, 0, W, 820);
  ctx.fillStyle = "#2b2924";
  ctx.fillRect(0, 820, W, 260);
  strokeStyle(ctx, 4.5);
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(W, 820);
  ctx.stroke();

  // Starry night window on the left
  ctx.fillStyle = "#0b132b";
  ctx.fillRect(110, 150, 380, 390);
  strokeStyle(ctx, 8, "#1e293b");
  ctx.strokeRect(110, 150, 380, 390);
  // Window mullions
  ctx.beginPath();
  ctx.moveTo(300, 150);
  ctx.lineTo(300, 540);
  ctx.moveTo(110, 345);
  ctx.lineTo(490, 345);
  ctx.stroke();

  // Stars & moon
  ctx.fillStyle = "#fef9c3";
  ctx.beginPath();
  ctx.arc(415, 225, 26, 0, Math.PI * 2);
  ctx.fill();
  const stars = [[165, 210], [220, 260], [180, 300], [350, 190], [440, 300], [250, 410], [390, 440]];
  stars.forEach(([sx, sy], i) => {
    const a = 0.45 + Math.sin(t * 2 + i) * 0.35;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bookshelves / equipment racks on right
  for (let s = 0; s < 2; s++) {
    const bx = 1230 + s * 300;
    ctx.fillStyle = "#3b2c20";
    strokeStyle(ctx, 4);
    ctx.fillRect(bx, 180, 250, 640);
    ctx.strokeRect(bx, 180, 250, 640);
    for (let row = 0; row < 5; row++) {
      const ry = 290 + row * 105;
      ctx.fillStyle = "#261c14";
      ctx.fillRect(bx + 10, ry, 230, 12);
      // Colored book spines
      for (let b = 0; b < 9; b++) {
        ctx.fillStyle = ["#475569", "#7f1d1d", "#1e3a8a", "#14532d", "#78350f"][(b + row + s) % 5];
        const bh = 54 + ((b * 13 + row * 7) % 24);
        ctx.fillRect(bx + 18 + b * 23, ry - bh, 19, bh);
        ctx.strokeRect(bx + 18 + b * 23, ry - bh, 19, bh);
      }
    }
  }

  // Desk with green reading lamp (warm light pool)
  ctx.fillStyle = "#4f3828";
  strokeStyle(ctx, 4.5);
  ctx.fillRect(620, 690, 480, 130);
  ctx.strokeRect(620, 690, 480, 130);

  // Green desk lamp
  ctx.fillStyle = "#15803d";
  ctx.beginPath();
  ctx.moveTo(960, 625);
  ctx.lineTo(1030, 625);
  ctx.lineTo(1045, 650);
  ctx.lineTo(945, 650);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#334155";
  ctx.fillRect(990, 650, 10, 40);
  ctx.fillRect(970, 682, 50, 10);

  const lampGlow = ctx.createRadialGradient(995, 665, 10, 995, 700, 320);
  lampGlow.addColorStop(0, "rgba(254, 240, 138, 0.32)");
  lampGlow.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = lampGlow;
  ctx.fillRect(600, 400, 760, 560);

  if (roomLabel) {
    ctx.fillStyle = "#1e293b";
    strokeStyle(ctx, 3.5);
    ctx.fillRect(730, 165, 290, 46);
    ctx.strokeRect(730, 165, 290, 46);
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "800 24px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(roomLabel, 875, 196);
  }

  drawVignette(ctx, W, H, 0.55);
}

function drawReadingRoom(ctx, W, H, roomLabel) {
  ctx.fillStyle = "#393d42";
  ctx.fillRect(0, 0, W, 820);
  ctx.fillStyle = "#26292e";
  ctx.fillRect(0, 820, W, 260);
  strokeStyle(ctx, 4.5);
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(W, 820);
  ctx.stroke();

  // Heavy barricaded door on left
  drawDoor(ctx, 180, 400, 190, 420, roomLabel || "PHÒNG ĐỌC 3", "#4c3222");

  // Wooden plank barricades across door
  ctx.save();
  strokeStyle(ctx, 3.5);
  ctx.fillStyle = "#785334";
  ctx.translate(275, 560);
  ctx.rotate(-0.14);
  ctx.fillRect(-115, -14, 230, 28);
  ctx.strokeRect(-115, -14, 230, 28);
  ctx.rotate(0.28);
  ctx.fillRect(-115, 36, 230, 28);
  ctx.strokeRect(-115, 36, 230, 28);
  ctx.restore();

  // Long wooden table in center-right
  ctx.fillStyle = "#5c4028";
  strokeStyle(ctx, 4.5);
  ctx.fillRect(880, 680, 760, 26);
  ctx.strokeRect(880, 680, 760, 26);
  ctx.fillRect(920, 706, 22, 114);
  ctx.strokeRect(920, 706, 22, 114);
  ctx.fillRect(1580, 706, 22, 114);
  ctx.strokeRect(1580, 706, 22, 114);

  // High transom windows
  for (let i = 0; i < 3; i++) {
    const wx = 700 + i * 360;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(wx, 180, 280, 120);
    strokeStyle(ctx, 5);
    ctx.strokeRect(wx, 180, 280, 120);
  }

  drawVignette(ctx, W, H, 0.56);
}

function drawGlassSkybridge(ctx, W, H, t) {
  // Deep night sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0b1320");
  sky.addColorStop(0.65, "#1b2838");
  sky.addColorStop(1, "#0f1722");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Distant campus/city silhouette buildings with scattered yellow windows
  const buildings = [
    [40, 190, 220, 560],
    [290, 140, 260, 610],
    [600, 230, 240, 520],
    [920, 120, 290, 630],
    [1260, 180, 250, 570],
    [1560, 150, 320, 600],
  ];
  buildings.forEach(([bx, by, bw, bh], bi) => {
    ctx.fillStyle = "#16202e";
    ctx.fillRect(bx, by, bw, bh);
    strokeStyle(ctx, 3, "#090d14");
    ctx.strokeRect(bx, by, bw, bh);
    for (let wy = by + 26; wy < by + bh - 60; wy += 42) {
      for (let wx = bx + 24; wx < bx + bw - 34; wx += 44) {
        const lit = ((wx * 7 + wy * 13 + bi * 19) % 11) === 0;
        ctx.fillStyle = lit ? "rgba(253, 224, 71, 0.72)" : "rgba(15, 23, 42, 0.55)";
        ctx.fillRect(wx, wy, 22, 24);
      }
    }
  });

  // Lower dark courtyard packed with distant zombie crowd
  ctx.fillStyle = "#0b1118";
  ctx.fillRect(0, 740, W, 340);

  // Elevated glass skybridge walkway (horizontal deck at y=580)
  ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
  ctx.fillRect(0, 260, W, 320);

  // Glass window vertical frames
  strokeStyle(ctx, 6, "#1e293b");
  for (let x = 0; x <= W; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, 260);
    ctx.lineTo(x, 580);
    ctx.stroke();
  }
  // Roof beam and floor beam of skybridge
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 230, W, 34);
  ctx.strokeRect(0, 230, W, 34);
  ctx.fillRect(0, 580, W, 42);
  ctx.strokeRect(0, 580, W, 42);

  // Glass diagonal reflection streaks
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let x = 80; x < W; x += 480) {
    ctx.beginPath();
    ctx.moveTo(x, 264);
    ctx.lineTo(x + 70, 264);
    ctx.lineTo(x - 30, 580);
    ctx.lineTo(x - 100, 580);
    ctx.closePath();
    ctx.fill();
  }

  drawVignette(ctx, W, H, 0.45);
}

function drawSupermarketAisle(ctx, W, H, t) {
  ctx.fillStyle = "#1e242b";
  ctx.fillRect(0, 0, W, 820);
  ctx.fillStyle = "#2b313a";
  ctx.fillRect(0, 820, W, 260);
  strokeStyle(ctx, 4);
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(W, 820);
  ctx.stroke();

  // Supermarket shelving units
  for (let s = 0; s < 3; s++) {
    const sx = 120 + s * 590;
    ctx.fillStyle = "#334155";
    strokeStyle(ctx, 4.5);
    ctx.fillRect(sx, 220, 480, 600);
    ctx.strokeRect(sx, 220, 480, 600);
    for (let row = 0; row < 4; row++) {
      const ry = 350 + row * 125;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(sx, ry, 480, 14);
      // Boxes / cans on shelf (some gaps = looted)
      for (let item = 0; item < 7; item++) {
        if ((item + row + s) % 3 === 0) continue;
        ctx.fillStyle = ["#dc2626", "#2563eb", "#ca8a04", "#16a34a", "#e2e8f0"][(item + row) % 5];
        const iw = 44;
        const ih = 58 + ((item * 11) % 24);
        ctx.fillRect(sx + 24 + item * 64, ry - ih, iw, ih);
        ctx.strokeRect(sx + 24 + item * 64, ry - ih, iw, ih);
      }
    }
  }

  // Hanging aisle sign
  ctx.fillStyle = "#b91c1c";
  strokeStyle(ctx, 4);
  ctx.fillRect(780, 88, 360, 64);
  ctx.strokeRect(780, 88, 360, 64);
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 30px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("LỐI 4 · ĐỒ HỘP & NƯỚC", 960, 130);

  drawVignette(ctx, W, H, 0.62);
}

function drawApartmentBalcony(ctx, W, H, t) {
  // Dramatic apocalypse night sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#090d16");
  sky.addColorStop(0.6, "#1f1d2b");
  sky.addColorStop(1, "#3b1d1e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Distant burning glow on horizon
  const fire = ctx.createRadialGradient(1420, 680, 20, 1420, 680, 480);
  fire.addColorStop(0, `rgba(239, 68, 68, ${0.42 + Math.sin(t * 5) * 0.06})`);
  fire.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = fire;
  ctx.fillRect(800, 200, 1120, 880);

  // Skyline towers
  const towers = [[80, 280, 180, 540], [310, 200, 220, 620], [610, 310, 170, 510], [1160, 240, 240, 580], [1480, 170, 280, 650]];
  towers.forEach(([tx, ty, tw, th]) => {
    ctx.fillStyle = "#111622";
    ctx.fillRect(tx, ty, tw, th);
    strokeStyle(ctx, 3);
    ctx.strokeRect(tx, ty, tw, th);
  });

  // Balcony concrete floor & metal railing
  ctx.fillStyle = "#334155";
  strokeStyle(ctx, 5);
  ctx.fillRect(0, 820, W, 260);
  ctx.strokeRect(0, 820, W, 260);

  // Railing bars
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 650, W, 18);
  ctx.strokeRect(0, 650, W, 18);
  for (let x = 60; x < W; x += 95) {
    ctx.fillRect(x, 668, 12, 152);
    ctx.strokeRect(x, 668, 12, 152);
  }

  drawVignette(ctx, W, H, 0.45);
}

function drawDarkKitchen(ctx, W, H) {
  // Softly dark blurred interior ideal for tight close-up character dialogue
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#1c2228");
  grad.addColorStop(0.5, "#283038");
  grad.addColorStop(1, "#14181d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.filter = "blur(6px)";
  ctx.fillStyle = "#374151";
  ctx.fillRect(140, 180, 560, 240);
  ctx.fillRect(1220, 180, 560, 240);
  ctx.fillStyle = "#4b5563";
  ctx.fillRect(0, 740, W, 340);
  ctx.restore();

  drawVignette(ctx, W, H, 0.68);
}

function drawRadioCloseup(ctx, W, H, t, freq, place) {
  ctx.fillStyle = "#0e1319";
  ctx.fillRect(0, 0, W, H);

  // Wooden table surface
  ctx.fillStyle = "#2b2119";
  strokeStyle(ctx, 5);
  ctx.fillRect(0, 740, W, 340);
  ctx.beginPath();
  ctx.moveTo(0, 740);
  ctx.lineTo(W, 740);
  ctx.stroke();

  // Radio body centered
  const rx = 560;
  const ry = 310;
  const rw = 800;
  const rh = 440;

  // Antenna
  strokeStyle(ctx, 10, "#94a3b8");
  ctx.beginPath();
  ctx.moveTo(rx + rw - 90, ry);
  ctx.lineTo(rx + rw + 60, 70);
  ctx.stroke();
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.arc(rx + rw + 60, 70, 12, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing radio waves around antenna tip
  for (let i = 0; i < 3; i++) {
    const prog = (t * 0.9 + i * 0.33) % 1;
    ctx.strokeStyle = `rgba(74, 222, 128, ${0.75 * (1 - prog)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rx + rw + 60, 70, 24 + prog * 110, 0, Math.PI * 2);
    ctx.stroke();
  }

  strokeStyle(ctx, 7, "#090b10");
  ctx.fillStyle = "#334155";
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeRect(rx, ry, rw, rh);

  // Speaker grille left
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(rx + 46, ry + 52, 310, 336);
  ctx.strokeRect(rx + 46, ry + 52, 310, 336);
  ctx.fillStyle = "#0f172a";
  for (let gy = ry + 78; gy < ry + 370; gy += 28) {
    ctx.fillRect(rx + 68, gy, 266, 12);
  }

  // Glowing green LCD frequency display
  ctx.fillStyle = "#052e16";
  ctx.fillRect(rx + 400, ry + 64, 348, 165);
  ctx.strokeRect(rx + 400, ry + 64, 348, 165);

  const glow = 0.85 + Math.sin(t * 8) * 0.15;
  ctx.fillStyle = `rgba(74, 222, 128, ${glow})`;
  ctx.font = "900 84px 'Consolas', monospace";
  ctx.textAlign = "center";
  ctx.fillText(freq || "87.5", rx + 574, ry + 152);
  ctx.font = "800 32px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(`FM · ${place || "KHU AN TOÀN"}`, rx + 574, ry + 206);

  // Tuning knobs
  [rx + 475, rx + 675].forEach((kx) => {
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(kx, ry + 322, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.arc(kx + 18, ry + 306, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  drawVignette(ctx, W, H, 0.58);
}

function drawRoadEscape(ctx, W, H, t, plate) {
  // Dramatic dawn/daylight sky
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, "#1e3a5f");
  sky.addColorStop(0.65, "#476a8a");
  sky.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 560);

  // Distant city silhouette
  ctx.fillStyle = "#334155";
  const sil = [[120, 440, 100, 120], [260, 400, 120, 160], [1480, 410, 130, 150], [1650, 440, 140, 120]];
  sil.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));

  // Green roadside grass
  ctx.fillStyle = "#365314";
  ctx.fillRect(0, 560, W, 520);

  // Perspective asphalt highway
  ctx.fillStyle = "#27272a";
  ctx.beginPath();
  ctx.moveTo(810, 560);
  ctx.lineTo(1110, 560);
  ctx.lineTo(1740, H);
  ctx.lineTo(180, H);
  ctx.closePath();
  ctx.fill();
  strokeStyle(ctx, 5);
  ctx.stroke();

  // Animated dashed road center line
  ctx.fillStyle = "#facc15";
  for (let i = 0; i < 6; i++) {
    const p = ((i / 6) + (t * 0.45)) % 1;
    const y = 570 + p * p * 510;
    const h = 14 + p * 64;
    const w = 8 + p * 18;
    ctx.fillRect(960 - w / 2, y, w, h);
  }

  // Rear view of Olive-Green Survival SUV driving forward
  const bounce = Math.sin(t * 14) * 2.5;
  ctx.save();
  ctx.translate(960, 815 + bounce);
  strokeStyle(ctx, 5);
  // Wheels
  ctx.fillStyle = "#090b10";
  ctx.fillRect(-175, 40, 62, 62);
  ctx.fillRect(113, 40, 62, 62);
  // SUV body
  ctx.fillStyle = "#3f6212";
  ctx.fillRect(-190, -110, 380, 165);
  ctx.strokeRect(-190, -110, 380, 165);
  // Upper cabin
  ctx.beginPath();
  ctx.moveTo(-155, -110);
  ctx.lineTo(-125, -205);
  ctx.lineTo(125, -205);
  ctx.lineTo(155, -110);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rear windshield
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-110, -190, 220, 70);
  ctx.strokeRect(-110, -190, 220, 70);
  // Tail lights
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-176, -85, 42, 42);
  ctx.strokeRect(-176, -85, 42, 42);
  ctx.fillRect(134, -85, 42, 42);
  ctx.strokeRect(134, -85, 42, 42);
  // License plate
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(-68, -28, 136, 44);
  ctx.strokeRect(-68, -28, 136, 44);
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 24px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(plate || "51K-2026", 0, 2);
  ctx.restore();

  drawVignette(ctx, W, H, 0.32);
}

function drawInfographicDark(ctx, W, H) {
  const grad = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, W * 0.7);
  grad.addColorStop(0, "#1e293b");
  grad.addColorStop(1, "#0b1120");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle tactical grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}
