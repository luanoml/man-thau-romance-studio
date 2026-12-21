/**
 * survival-studio · engine/backgrounds-romance.js
 * 10 Atmospheric 2D Romance / Drama ("Ngôn Tình") Backdrops (1920x1080).
 * Warm golden lighting, rain reflections, cherry blossoms, penthouse skyline, wedding hall & seaside sunset.
 */

function st(ctx, lw = 4, color = "#1a1423") {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

function softVignette(ctx, W, H, intensity = 0.36) {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.46, H * 0.28, W * 0.5, H * 0.5, W * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(18,10,24,${intensity})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawBokeh(ctx, W, H, t, count = 22, palette = ["rgba(253,224,71,0.22)", "rgba(251,146,60,0.2)", "rgba(244,114,182,0.22)"]) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = (i * 193 + Math.sin(t * 0.4 + i) * 35) % W;
    const y = (i * 107 + Math.cos(t * 0.35 + i * 1.3) * 24) % (H * 0.78);
    const r = 18 + (i % 5) * 14;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRainStreaks(ctx, W, H, t, count = 80) {
  ctx.save();
  ctx.strokeStyle = "rgba(191, 219, 254, 0.42)";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < count; i++) {
    const x = ((i * 179 + t * 210) % (W + 180)) - 90;
    const y = ((i * 113 + t * 880) % (H + 140)) - 70;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 14, y + 40);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSakuraPetals(ctx, W, H, t, count = 42) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = ((i * 157 + t * (45 + (i % 4) * 14) + Math.sin(t * 1.4 + i) * 55) % (W + 120)) - 60;
    const y = ((i * 89 + t * (55 + (i % 5) * 16)) % (H + 80)) - 40;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 1.5 + i);
    ctx.fillStyle = i % 2 === 0 ? "rgba(251, 207, 232, 0.85)" : "rgba(244, 114, 182, 0.72)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export const ROMANCE_BACKGROUND_LIST = [
  { id: "romance_rain_street", name: "💕 Phố đêm mưa rơi dưới đèn vàng" },
  { id: "romance_cafe_window", name: "💕 Quán cà phê ấm nhìn ra phố mưa" },
  { id: "romance_penthouse", name: "💕 Căn hộ tổng tài nhìn ra thành phố đêm" },
  { id: "romance_office_ceo", name: "💕 Văn phòng tổng giám đốc kính lớn" },
  { id: "romance_wedding_hall", name: "💕 Lễ đường hoa trắng & đèn chùm" },
  { id: "romance_hospital_room", name: "💕 Phòng bệnh sáng ấm có bình hoa" },
  { id: "romance_airport_departure", name: "💕 Sảnh chia tay sân bay chiều hoàng hôn" },
  { id: "romance_cherry_blossom", name: "💕 Con đường hoa anh đào cánh hoa bay" },
  { id: "romance_bedroom_night", name: "💕 Phòng ngủ đèn vàng ấm & rèm đêm" },
  { id: "romance_seaside_sunset", name: "💕 Bãi biển hoàng hôn hồng tím lãng mạn" },
];

export function drawRomanceBackground(ctx, bgId, opts = {}) {
  const W = 1920;
  const H = 1080;
  const { t = 0 } = opts;

  switch (bgId) {
    case "romance_rain_street": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#121629");
      sky.addColorStop(0.65, "#232946");
      sky.addColorStop(1, "#352f44");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 820);

      // Soft city buildings behind
      [[60, 260, 260, 560], [360, 190, 310, 630], [1220, 210, 290, 610], [1560, 270, 300, 550]].forEach(([x, y, w, h]) => {
        ctx.fillStyle = "#1b1f38";
        ctx.fillRect(x, y, w, h);
        for (let wy = y + 36; wy < y + h - 80; wy += 52) {
          for (let wx = x + 32; wx < x + w - 42; wx += 54) {
            if ((wx + wy) % 3 !== 0) continue;
            ctx.fillStyle = "rgba(253, 224, 71, 0.35)";
            ctx.fillRect(wx, wy, 26, 30);
          }
        }
      });

      // Warm vintage streetlamps
      [340, 1580].forEach((lx) => {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(lx - 8, 220, 16, 600);
        const halo = ctx.createRadialGradient(lx, 220, 10, lx, 260, 320);
        halo.addColorStop(0, "rgba(254, 240, 138, 0.55)");
        halo.addColorStop(0.5, "rgba(251, 146, 60, 0.18)");
        halo.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(lx - 320, 0, 640, 620);
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(lx, 220, 20, 0, Math.PI * 2);
        ctx.fill();
      });

      // Wet reflective pavement
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(0, 820, W, 260);
      [340, 1580].forEach((lx) => {
        const ref = ctx.createRadialGradient(lx, 900, 12, lx, 900, 180);
        ref.addColorStop(0, "rgba(253, 224, 71, 0.25)");
        ref.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = ref;
        ctx.fillRect(lx - 180, 820, 360, 220);
      });
      st(ctx, 4.5); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      drawBokeh(ctx, W, H, t, 18);
      drawRainStreaks(ctx, W, H, t, 85);
      softVignette(ctx, W, H, 0.42);
      return true;
    }

    case "romance_cafe_window": {
      ctx.fillStyle = "#3b2820";
      ctx.fillRect(0, 0, W, 820);
      ctx.fillStyle = "#2b1d17";
      ctx.fillRect(0, 820, W, 260);

      // Large panoramic rain window
      const winG = ctx.createLinearGradient(0, 150, 0, 650);
      winG.addColorStop(0, "#1e293b");
      winG.addColorStop(1, "#334155");
      ctx.fillStyle = winG;
      st(ctx, 10, "#1e1410");
      ctx.fillRect(220, 150, 1480, 480);
      ctx.strokeRect(220, 150, 1480, 480);
      drawBokeh(ctx, 1480, 560, t, 16);

      // Warm hanging pendant lights
      [520, 960, 1400].forEach((lx) => {
        st(ctx, 4, "#1e1410");
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 125); ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(lx, 140, 26, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
        const g = ctx.createRadialGradient(lx, 150, 8, lx, 220, 260);
        g.addColorStop(0, "rgba(254, 240, 138, 0.36)");
        g.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(lx - 260, 120, 520, 400);
      });

      // Wooden cafe table & two cups
      ctx.fillStyle = "#5c3d2e";
      st(ctx, 4.5);
      ctx.fillRect(680, 680, 560, 26); ctx.strokeRect(680, 680, 560, 26);
      ctx.fillRect(945, 706, 30, 114); ctx.strokeRect(945, 706, 30, 114);
      // Coffee cups
      [810, 1080].forEach((cx) => {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(cx - 18, 646, 36, 34); ctx.strokeRect(cx - 18, 646, 36, 34);
      });
      softVignette(ctx, W, H, 0.38);
      return true;
    }

    case "romance_penthouse": {
      const sky = ctx.createLinearGradient(0, 0, 0, 760);
      sky.addColorStop(0, "#0f172a");
      sky.addColorStop(0.6, "#1e1b4b");
      sky.addColorStop(1, "#4c1d95");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 760);

      // Luxury city skyline through floor-to-ceiling windows
      [[80, 280, 190, 480], [310, 190, 220, 570], [600, 260, 180, 500], [840, 150, 250, 610], [1160, 220, 220, 540], [1440, 180, 240, 580], [1710, 290, 170, 470]].forEach(([x, y, w, h], bi) => {
        ctx.fillStyle = "#11162a";
        ctx.fillRect(x, y, w, h);
        for (let wy = y + 26; wy < y + h - 40; wy += 36) {
          for (let wx = x + 22; wx < x + w - 28; wx += 36) {
            if ((wx * 3 + wy * 5 + bi) % 4 !== 0) continue;
            ctx.fillStyle = (wx + bi) % 2 === 0 ? "rgba(253,224,71,0.68)" : "rgba(244,114,182,0.5)";
            ctx.fillRect(wx, wy, 16, 18);
          }
        }
      });

      // Floor-to-ceiling window frames
      st(ctx, 8, "#1e293b");
      for (let x = 0; x <= W; x += 384) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 820); ctx.stroke();
      }
      // Polished marble floor
      const fl = ctx.createLinearGradient(0, 820, 0, H);
      fl.addColorStop(0, "#27233a"); fl.addColorStop(1, "#161322");
      ctx.fillStyle = fl; ctx.fillRect(0, 820, W, 260);
      st(ctx, 4.5); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      drawBokeh(ctx, W, 720, t, 14);
      softVignette(ctx, W, H, 0.36);
      return true;
    }

    case "romance_office_ceo": {
      const sky = ctx.createLinearGradient(0, 0, 0, 740);
      sky.addColorStop(0, "#1e3a5f");
      sky.addColorStop(0.65, "#475569");
      sky.addColorStop(1, "#f59e0b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 740);

      // Left & right executive walnut wall panels
      ctx.fillStyle = "#2d2424";
      ctx.fillRect(0, 0, 260, 820);
      ctx.fillRect(1660, 0, 260, 820);
      st(ctx, 6, "#181212");
      ctx.strokeRect(260, 80, 1400, 680);

      // Executive floor & desk
      ctx.fillStyle = "#221e24";
      ctx.fillRect(0, 820, W, 260);
      ctx.fillStyle = "#4a3228";
      st(ctx, 5);
      ctx.fillRect(1120, 670, 520, 150); ctx.strokeRect(1120, 670, 520, 150);
      softVignette(ctx, W, H, 0.34);
      return true;
    }

    case "romance_wedding_hall": {
      const bg = ctx.createLinearGradient(0, 0, 0, 820);
      bg.addColorStop(0, "#2e1f33");
      bg.addColorStop(0.55, "#4a2c44");
      bg.addColorStop(1, "#6b3f5b");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, 820);

      // Floral white-and-pink wedding arch center
      st(ctx, 18, "#fce7f3");
      ctx.beginPath(); ctx.arc(960, 540, 320, Math.PI, Math.PI * 2); ctx.stroke();
      for (let i = 0; i <= 12; i++) {
        const ang = Math.PI + (i / 12) * Math.PI;
        const fx = 960 + Math.cos(ang) * 320;
        const fy = 540 + Math.sin(ang) * 320;
        ctx.fillStyle = i % 2 === 0 ? "#fdf2f8" : "#f9a8d4";
        ctx.beginPath(); ctx.arc(fx, fy, 26, 0, Math.PI * 2); ctx.fill();
      }
      // Chandelier glow top center
      const ch = ctx.createRadialGradient(960, 120, 15, 960, 160, 420);
      ch.addColorStop(0, "rgba(254, 249, 195, 0.58)");
      ch.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = ch; ctx.fillRect(500, 0, 920, 560);

      // Ivory aisle carpet
      ctx.fillStyle = "#3f263a"; ctx.fillRect(0, 820, W, 260);
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath(); ctx.moveTo(740, 820); ctx.lineTo(1180, 820); ctx.lineTo(1480, H); ctx.lineTo(440, H); ctx.closePath(); ctx.fill();
      drawSakuraPetals(ctx, W, H, t, 28);
      softVignette(ctx, W, H, 0.3);
      return true;
    }

    case "romance_hospital_room": {
      const wall = ctx.createLinearGradient(0, 0, 0, 820);
      wall.addColorStop(0, "#cbd5e1");
      wall.addColorStop(1, "#94a3b8");
      ctx.fillStyle = wall; ctx.fillRect(0, 0, W, 820);
      ctx.fillStyle = "#64748b"; ctx.fillRect(0, 820, W, 260);

      // Sunlit curtained window
      ctx.fillStyle = "#fef9c3";
      st(ctx, 6, "#475569");
      ctx.fillRect(180, 160, 540, 420); ctx.strokeRect(180, 160, 540, 420);
      const sun = ctx.createLinearGradient(180, 160, 900, 820);
      sun.addColorStop(0, "rgba(254, 249, 195, 0.45)");
      sun.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = sun; ctx.fillRect(180, 160, 820, 680);

      // Clean white hospital bed + bedside bouquet
      ctx.fillStyle = "#f8fafc";
      st(ctx, 4.5, "#1e293b");
      ctx.fillRect(1080, 640, 620, 90); ctx.strokeRect(1080, 640, 620, 90);
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(1100, 650, 440, 70);
      // Flower vase
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(960, 700, 64, 120); ctx.strokeRect(960, 700, 64, 120);
      ctx.fillStyle = "#f472b6";
      ctx.beginPath(); ctx.arc(992, 685, 22, 0, Math.PI * 2); ctx.fill();
      softVignette(ctx, W, H, 0.28);
      return true;
    }

    case "romance_airport_departure": {
      const sky = ctx.createLinearGradient(0, 0, 0, 660);
      sky.addColorStop(0, "#312e81");
      sky.addColorStop(0.55, "#b45309");
      sky.addColorStop(1, "#fcd34d");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 660);

      // Slanted terminal glass frames
      st(ctx, 10, "#1e293b");
      for (let x = 160; x < W; x += 340) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 65, 660); ctx.stroke();
      }
      // Distant airplane taking off
      ctx.save();
      const px = 1280 + ((t * 28) % 380);
      const py = 320 - ((t * 9) % 120);
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.ellipse(px, py, 56, 12, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#27273a"; ctx.fillRect(0, 660, W, 420);
      st(ctx, 4.5); ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();
      softVignette(ctx, W, H, 0.35);
      return true;
    }

    case "romance_cherry_blossom": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#fda4af");
      sky.addColorStop(0.55, "#fbcfe8");
      sky.addColorStop(1, "#fef3c7");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 820);

      // Cherry blossom tree canopies left & right
      [[180, 320, 260], [420, 260, 220], [1500, 270, 240], [1760, 340, 260]].forEach(([tx, ty, tr]) => {
        ctx.fillStyle = "#5c3d2e";
        ctx.fillRect(tx - 24, ty, 48, 820 - ty);
        ctx.fillStyle = "#f9a8d4";
        ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fce7f3";
        ctx.beginPath(); ctx.arc(tx - 45, ty - 35, tr * 0.65, 0, Math.PI * 2); ctx.fill();
      });

      // Park walkway
      ctx.fillStyle = "#64748b"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 4.5, "#334155"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      drawSakuraPetals(ctx, W, H, t, 55);
      softVignette(ctx, W, H, 0.22);
      return true;
    }

    case "romance_bedroom_night": {
      ctx.fillStyle = "#241d2e";
      ctx.fillRect(0, 0, W, 820);
      ctx.fillStyle = "#191321";
      ctx.fillRect(0, 820, W, 260);

      // Moonlit balcony curtains
      ctx.fillStyle = "#0f172a";
      st(ctx, 6, "#140f1c");
      ctx.fillRect(620, 140, 680, 480); ctx.strokeRect(620, 140, 680, 480);
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath(); ctx.arc(1140, 240, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#4c355c";
      ctx.fillRect(590, 130, 150, 520); ctx.strokeRect(590, 130, 150, 520);
      ctx.fillRect(1180, 130, 150, 520); ctx.strokeRect(1180, 130, 150, 520);

      // Warm bedside lamp glow
      const lamp = ctx.createRadialGradient(340, 560, 12, 340, 580, 340);
      lamp.addColorStop(0, "rgba(253, 186, 116, 0.45)");
      lamp.addColorStop(1, "rgba(253, 186, 116, 0)");
      ctx.fillStyle = lamp; ctx.fillRect(0, 240, 700, 660);
      softVignette(ctx, W, H, 0.44);
      return true;
    }

    case "romance_seaside_sunset": {
      const sky = ctx.createLinearGradient(0, 0, 0, 580);
      sky.addColorStop(0, "#3b0764");
      sky.addColorStop(0.45, "#be185d");
      sky.addColorStop(0.82, "#fb923c");
      sky.addColorStop(1, "#fde047");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 580);

      // Setting sun over horizon
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.arc(960, 560, 115, Math.PI, Math.PI * 2); ctx.fill();

      // Ocean with shimmering sunset reflection
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(0, 560, W, 260);
      ctx.fillStyle = "rgba(253, 224, 71, 0.45)";
      for (let i = 0; i < 12; i++) {
        const w = 180 - i * 10;
        const dx = Math.sin(t * 2.2 + i) * 24;
        ctx.fillRect(960 - w / 2 + dx, 576 + i * 19, w, 7);
      }

      // Warm sandy beach
      ctx.fillStyle = "#78533b";
      ctx.fillRect(0, 820, W, 260);
      st(ctx, 4, "#3b2318"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      softVignette(ctx, W, H, 0.28);
      return true;
    }

    case "ancient_palace_courtyard": {
      const sky = ctx.createLinearGradient(0, 0, 0, 720);
      sky.addColorStop(0, "#121024");
      sky.addColorStop(0.55, "#2b1938");
      sky.addColorStop(1, "#5c2745");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 720);
      // Giant luminous full moon
      const moonG = ctx.createRadialGradient(1480, 210, 40, 1480, 210, 260);
      moonG.addColorStop(0, "rgba(254, 249, 195, 0.95)");
      moonG.addColorStop(0.4, "rgba(254, 240, 138, 0.26)");
      moonG.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = moonG; ctx.fillRect(1180, 0, 620, 500);
      ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(1480, 210, 88, 0, Math.PI * 2); ctx.fill();

      // Imperial curved pagoda roofline silhouette
      ctx.fillStyle = "#1c1221";
      ctx.beginPath();
      ctx.moveTo(220, 460); ctx.quadraticCurveTo(960, 290, 1700, 460);
      ctx.lineTo(1580, 510); ctx.lineTo(340, 510); ctx.closePath(); ctx.fill();
      // Vermilion palace pillars & warm lattice windows
      ctx.fillStyle = "#7f1d1d";
      [380, 660, 1260, 1540].forEach((px) => { ctx.fillRect(px, 490, 44, 330); });
      ctx.fillStyle = "rgba(253, 224, 71, 0.22)";
      ctx.fillRect(720, 530, 520, 260);
      // Hanging red silk palace lanterns
      [480, 960, 1440].forEach((lx, i) => {
        const sw = Math.sin(t * 1.4 + i) * 7;
        const g = ctx.createRadialGradient(lx + sw, 510, 8, lx + sw, 510, 120);
        g.addColorStop(0, "rgba(251, 146, 60, 0.65)"); g.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = g; ctx.fillRect(lx - 130, 390, 260, 240);
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.ellipse(lx + sw, 510, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fbbf24"; ctx.fillRect(lx + sw - 12, 474, 24, 7); ctx.fillRect(lx + sw - 12, 542, 24, 7);
      });
      // Stone courtyard steps
      ctx.fillStyle = "#2b2533"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 4, "#15101a"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      softVignette(ctx, W, H, 0.36);
      return true;
    }

    case "ancient_peach_pavilion": {
      const sky = ctx.createLinearGradient(0, 0, 0, 740);
      sky.addColorStop(0, "#fbcfe8");
      sky.addColorStop(0.52, "#fde6e8");
      sky.addColorStop(1, "#fef3c7");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 740);
      // Distant misty ink mountains
      ctx.fillStyle = "rgba(157, 134, 168, 0.34)";
      ctx.beginPath(); ctx.moveTo(0, 620); ctx.quadraticCurveTo(380, 340, 780, 560);
      ctx.quadraticCurveTo(1240, 310, 1920, 580); ctx.lineTo(1920, 740); ctx.lineTo(0, 740); ctx.closePath(); ctx.fill();
      // Lotus lake & wooden pavilion railing
      ctx.fillStyle = "#93c5fd"; ctx.fillRect(0, 640, W, 180);
      ctx.fillStyle = "rgba(255, 241, 242, 0.45)";
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(((i * 260 + t * 18) % W), 675 + (i % 3) * 32, 110, 6);
      }
      // Peach blossom trees left & right
      [[170, 290, 250], [1740, 300, 260]].forEach(([tx, ty, tr]) => {
        ctx.fillStyle = "#5c3a2a"; ctx.fillRect(tx - 24, ty, 48, 820 - ty);
        ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fbcfe8"; ctx.beginPath(); ctx.arc(tx - 40, ty - 30, tr * 0.68, 0, Math.PI * 2); ctx.fill();
      });
      // Red lacquered pavilion deck
      ctx.fillStyle = "#7c2d12"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 5, "#431407"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      drawSakuraPetals(ctx, W, H, t, 48);
      softVignette(ctx, W, H, 0.22);
      return true;
    }

    case "ancient_bamboo_forest": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#0f2e2b");
      sky.addColorStop(0.55, "#1d4d44");
      sky.addColorStop(1, "#a7f3d0");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 820);
      // Golden sunbeam shafts filtering through bamboo
      ctx.save();
      ctx.fillStyle = "rgba(254, 249, 195, 0.14)";
      ctx.beginPath(); ctx.moveTo(420, 0); ctx.lineTo(740, 0); ctx.lineTo(1240, 820); ctx.lineTo(860, 820); ctx.closePath(); ctx.fill();
      ctx.restore();
      // Layered swaying bamboo stalks
      for (let i = 0; i < 16; i++) {
        const bx = 70 + i * 124;
        const sw = Math.sin(t * 1.1 + i) * 6;
        ctx.strokeStyle = i % 2 === 0 ? "#14532d" : "#166534";
        ctx.lineWidth = i % 3 === 0 ? 22 : 14;
        ctx.beginPath(); ctx.moveTo(bx, 820); ctx.quadraticCurveTo(bx + sw, 410, bx + sw * 1.6, 0); ctx.stroke();
      }
      ctx.fillStyle = "#1a3629"; ctx.fillRect(0, 820, W, 260);
      softVignette(ctx, W, H, 0.32);
      return true;
    }

    case "ancient_lantern_street": {
      const sky = ctx.createLinearGradient(0, 0, 0, 720);
      sky.addColorStop(0, "#140c1f");
      sky.addColorStop(0.6, "#3b1735");
      sky.addColorStop(1, "#7c2d12");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 720);
      // Floating sky lanterns rising gently
      for (let i = 0; i < 18; i++) {
        const lx = ((i * 157 + Math.sin(t * 0.7 + i) * 35) % (W - 120)) + 60;
        const ly = 680 - (((i * 63 + t * (16 + (i % 4) * 5)) % 680));
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 46);
        g.addColorStop(0, "rgba(253, 224, 71, 0.85)"); g.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f97316"; ctx.fillRect(lx - 11, ly - 16, 22, 28);
      }
      // Ancient wooden bridge & river glow
      ctx.fillStyle = "#2e1a12"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 5, "#fbbf24"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      softVignette(ctx, W, H, 0.34);
      return true;
    }

    case "ancient_royal_chamber": {
      ctx.fillStyle = "#3b151a"; ctx.fillRect(0, 0, W, 820);
      // Silk folding screen (bình phong sơn thủy) in center
      ctx.fillStyle = "#fef3c7";
      st(ctx, 6, "#78350f");
      ctx.fillRect(520, 200, 880, 560); ctx.strokeRect(520, 200, 880, 560);
      ctx.fillStyle = "rgba(120, 113, 108, 0.25)";
      ctx.beginPath(); ctx.moveTo(520, 680); ctx.quadraticCurveTo(760, 380, 1020, 560);
      ctx.quadraticCurveTo(1220, 420, 1400, 620); ctx.lineTo(1400, 760); ctx.lineTo(520, 760); ctx.closePath(); ctx.fill();
      // Silk red curtains left & right
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(0, 0, 260, 820); ctx.fillRect(W - 260, 0, 260, 820);
      // Warm candle glow
      [350, 1570].forEach((cx) => {
        const cg = ctx.createRadialGradient(cx, 540, 12, cx, 540, 240);
        cg.addColorStop(0, "rgba(253, 224, 71, 0.45)"); cg.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = cg; ctx.fillRect(cx - 240, 300, 480, 480);
      });
      ctx.fillStyle = "#291214"; ctx.fillRect(0, 820, W, 260);
      softVignette(ctx, W, H, 0.36);
      return true;
    }

    case "medieval_castle_garden": {
      const sky = ctx.createLinearGradient(0, 0, 0, 740);
      sky.addColorStop(0, "#1e1b4b");
      sky.addColorStop(0.55, "#4c1d95");
      sky.addColorStop(1, "#f472b6");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 740);
      // Distant European castle spires
      ctx.fillStyle = "#1e1b2e";
      ctx.fillRect(720, 340, 480, 400);
      [[760, 220, 60], [960, 150, 85], [1160, 220, 60]].forEach(([tx, ty, tw]) => {
        ctx.beginPath(); ctx.moveTo(tx - tw / 2, ty + 140); ctx.lineTo(tx, ty); ctx.lineTo(tx + tw / 2, ty + 140); ctx.closePath(); ctx.fill();
      });
      // Stone garden terrace & rose hedges
      ctx.fillStyle = "#14532d"; ctx.fillRect(0, 680, W, 140);
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#f43f5e" : "#fda4af";
        ctx.beginPath(); ctx.arc(60 + i * 88, 725 + (i % 2) * 24, 12, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#475569"; ctx.fillRect(0, 820, W, 260);
      softVignette(ctx, W, H, 0.30);
      return true;
    }

    case "school_classroom_sunset": {
      const sky = ctx.createLinearGradient(0, 0, 0, 700);
      sky.addColorStop(0, "#7c2d12");
      sky.addColorStop(0.45, "#ea580c");
      sky.addColorStop(1, "#fde68a");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 700);
      // Warm classroom back wall & chalkboard
      ctx.fillStyle = "#fef3c7"; ctx.fillRect(0, 0, 560, 820);
      ctx.fillStyle = "#14532d"; st(ctx, 8, "#78350f");
      ctx.fillRect(60, 140, 420, 290); ctx.strokeRect(60, 140, 420, 290);
      // Large sunset classroom windows on right
      st(ctx, 10, "#92400e");
      for (let x = 560; x < W; x += 280) { ctx.strokeRect(x, 40, 280, 620); }
      // Flowing sheer white curtains in breeze
      const sw = Math.sin(t * 1.6) * 28;
      ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
      ctx.beginPath(); ctx.moveTo(560, 40); ctx.lineTo(740, 40); ctx.quadraticCurveTo(780 + sw, 360, 700 + sw * 1.2, 660); ctx.lineTo(560, 660); ctx.closePath(); ctx.fill();
      // Diagonal sunset sunbeams across wooden desks
      ctx.fillStyle = "rgba(254, 240, 138, 0.22)";
      ctx.beginPath(); ctx.moveTo(760, 40); ctx.lineTo(1360, 40); ctx.lineTo(940, 920); ctx.lineTo(420, 920); ctx.closePath(); ctx.fill();
      // Wooden classroom floor
      ctx.fillStyle = "#92400e"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 4, "#451a03"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      softVignette(ctx, W, H, 0.24);
      return true;
    }

    case "winter_snow_bridge": {
      const sky = ctx.createLinearGradient(0, 0, 0, 740);
      sky.addColorStop(0, "#0f172a");
      sky.addColorStop(0.55, "#1e3a5f");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 740);
      // Pale winter moon
      ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(1520, 180, 72, 0, Math.PI * 2); ctx.fill();
      // Snowy mountains & frozen river
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath(); ctx.moveTo(0, 680); ctx.lineTo(380, 420); ctx.lineTo(780, 640); ctx.lineTo(1260, 390); ctx.lineTo(1920, 660); ctx.lineTo(1920, 740); ctx.lineTo(0, 740); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#38bdf8"; ctx.globalAlpha = 0.28; ctx.fillRect(0, 700, W, 120); ctx.globalAlpha = 1;
      // Arched wooden bridge rail with warm snow-topped lanterns
      ctx.fillStyle = "#5c2b29"; ctx.fillRect(0, 790, W, 290);
      [340, 960, 1580].forEach((lx) => {
        const g = ctx.createRadialGradient(lx, 680, 6, lx, 680, 110);
        g.addColorStop(0, "rgba(253, 224, 71, 0.65)"); g.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 680, 110, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#78350f"; ctx.fillRect(lx - 10, 670, 20, 130);
        ctx.fillStyle = "#fef08a"; ctx.fillRect(lx - 18, 650, 36, 36);
      });
      // Snow cap line
      ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 786, W, 16);
      softVignette(ctx, W, H, 0.30);
      return true;
    }

    case "spring_flower_market": {
      const sky = ctx.createLinearGradient(0, 0, 0, 620);
      sky.addColorStop(0, "#7dd3fc");
      sky.addColorStop(0.6, "#e0f2fe");
      sky.addColorStop(1, "#fef9c3");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 620);
      // Charming pastel striped awnings & vintage shopfronts
      ctx.fillStyle = "#fffbeb"; ctx.fillRect(0, 300, W, 520);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#fb7185" : "#fff1f2";
        ctx.fillRect(i * 120, 250, 120, 90);
      }
      // Lush colorful flower stalls along street
      const flowerCols = ["#f43f5e", "#facc15", "#f472b6", "#c084fc", "#fb923c"];
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = flowerCols[i % flowerCols.length];
        ctx.beginPath(); ctx.arc(50 + i * 68, 720 + (i % 3) * 26, 26, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#cbd5e1"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 4, "#64748b"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      softVignette(ctx, W, H, 0.18);
      return true;
    }

    case "starry_rooftop_night": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#09071a");
      sky.addColorStop(0.5, "#1e1b4b");
      sky.addColorStop(1, "#4c1d95");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 820);
      // Twinkling Milky Way stars
      for (let i = 0; i < 90; i++) {
        const sx = (i * 197) % W;
        const sy = (i * 89) % 680;
        const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.beginPath(); ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2); ctx.fill();
      }
      // Distant glowing city skyline silhouette + rooftop railing
      ctx.fillStyle = "#0f172a";
      for (let x = 0; x < W; x += 130) {
        const bh = 120 + ((x * 7) % 180);
        ctx.fillRect(x, 760 - bh, 118, bh);
      }
      ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 5, "#64748b"); ctx.beginPath(); ctx.moveTo(0, 740); ctx.lineTo(W, 740); ctx.stroke();
      softVignette(ctx, W, H, 0.28);
      return true;
    }

    case "vintage_library_study": {
      ctx.fillStyle = "#291a12"; ctx.fillRect(0, 0, W, 820);
      // Tall wooden bookshelves with colorful antique book spines
      const bookCols = ["#991b1b", "#1e3a8a", "#065f46", "#92400e", "#581c87", "#b45309"];
      for (let row = 0; row < 4; row++) {
        const sy = 130 + row * 160;
        ctx.fillStyle = "#451a03"; ctx.fillRect(80, sy + 120, W - 160, 18);
        for (let b = 0; b < 46; b++) {
          ctx.fillStyle = bookCols[(b + row * 3) % bookCols.length];
          const bh = 86 + ((b * 13 + row * 7) % 30);
          ctx.fillRect(100 + b * 37, sy + 120 - bh, 31, bh);
        }
      }
      // Warm emerald banker lamps glow
      [480, 1440].forEach((lx) => {
        const g = ctx.createRadialGradient(lx, 620, 10, lx, 620, 260);
        g.addColorStop(0, "rgba(253, 224, 71, 0.42)"); g.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = g; ctx.fillRect(lx - 260, 360, 520, 520);
      });
      ctx.fillStyle = "#1c120c"; ctx.fillRect(0, 820, W, 260);
      softVignette(ctx, W, H, 0.42);
      return true;
    }

    case "moonlit_lotus_boat": {
      const sky = ctx.createLinearGradient(0, 0, 0, 580);
      sky.addColorStop(0, "#0b132b");
      sky.addColorStop(0.6, "#1c2541");
      sky.addColorStop(1, "#3a506b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 580);
      // Giant luminous silver-gold moon + reflection
      ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(960, 240, 105, 0, Math.PI * 2); ctx.fill();
      // Tranquil midnight lake & glowing pink lotuses
      ctx.fillStyle = "#112240"; ctx.fillRect(0, 580, W, 500);
      ctx.fillStyle = "rgba(254, 249, 195, 0.25)";
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(960 - (90 - i * 8) + Math.sin(t * 1.8 + i) * 16, 600 + i * 24, (90 - i * 8) * 2, 6);
      }
      // Lotus pads & glowing blossoms
      [[220, 880], [420, 940], [1480, 900], [1720, 860]].forEach(([lx, ly]) => {
        ctx.fillStyle = "#14532d"; ctx.beginPath(); ctx.ellipse(lx, ly, 68, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f9a8d4"; ctx.beginPath(); ctx.arc(lx, ly - 14, 20, 0, Math.PI * 2); ctx.fill();
      });
      // Wooden boat deck foreground
      ctx.fillStyle = "#5c3419";
      ctx.beginPath(); ctx.moveTo(260, 820); ctx.lineTo(1660, 820); ctx.lineTo(1540, 1080); ctx.lineTo(380, 1080); ctx.closePath(); ctx.fill();
      softVignette(ctx, W, H, 0.34);
      return true;
    }

    case "autumn_ginkgo_avenue": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#fef3c7");
      sky.addColorStop(0.55, "#fde68a");
      sky.addColorStop(1, "#fdba74");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 820);
      // Golden ginkgo tree canopies left & right
      [[180, 290, 260], [440, 240, 210], [1480, 250, 220], [1760, 310, 260]].forEach(([tx, ty, tr]) => {
        ctx.fillStyle = "#713f12"; ctx.fillRect(tx - 22, ty, 44, 820 - ty);
        ctx.fillStyle = "#eab308"; ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(tx - 40, ty - 30, tr * 0.65, 0, Math.PI * 2); ctx.fill();
      });
      // Golden leaf-covered park walkway
      ctx.fillStyle = "#a16207"; ctx.fillRect(0, 820, W, 260);
      st(ctx, 4, "#713f12"); ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      softVignette(ctx, W, H, 0.22);
      return true;
    }

    case "cyber_neon_rain": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#090814");
      sky.addColorStop(0.6, "#1e1033");
      sky.addColorStop(1, "#3b0764");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 820);
      // Glowing cyan & magenta neon storefront signs
      [[180, 280, 180, 70, "#ec4899"], [420, 220, 220, 60, "#06b6d4"], [1320, 250, 200, 66, "#ec4899"], [1600, 310, 160, 60, "#38bdf8"]].forEach(([nx, ny, nw, nh, col]) => {
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 28;
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(nx, ny, nw, nh);
        ctx.fillStyle = col; ctx.globalAlpha = 0.22; ctx.fillRect(nx, ny, nw, nh);
        ctx.restore();
      });
      // Wet asphalt reflecting neon glow
      ctx.fillStyle = "#111827"; ctx.fillRect(0, 820, W, 260);
      ctx.fillStyle = "rgba(236, 72, 153, 0.2)"; ctx.fillRect(140, 840, 340, 180);
      ctx.fillStyle = "rgba(6, 182, 212, 0.18)"; ctx.fillRect(1300, 850, 380, 180);
      softVignette(ctx, W, H, 0.36);
      return true;
    }

    default:
      return false;
  }
}
