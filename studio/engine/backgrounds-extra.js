/**
 * survival-studio · engine/backgrounds-extra.js
 * 30 Additional 2D Architectural & Atmospheric Survival Backdrops (1920x1080).
 * Brings Survival Studio to 41 total distinct 2D cartoon scenes.
 */

function st(ctx, lw = 4, color = "#0d1016") {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

function vignette(ctx, W, H, intensity = 0.54) {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.24, W * 0.5, H * 0.5, W * 0.68);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(4,6,10,${intensity})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function signBox(ctx, x, y, w, h, text, bg = "#1e293b", fg = "#f8fafc", sz = 24) {
  ctx.save();
  ctx.fillStyle = bg;
  st(ctx, 4);
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = fg;
  ctx.font = `900 ${sz}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function basicRoom(ctx, W, H, wallColor, lowerColor, floorColor, stripeColor = null) {
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, W, 560);
  ctx.fillStyle = lowerColor;
  ctx.fillRect(0, 560, W, 260);
  if (stripeColor) {
    ctx.fillStyle = stripeColor;
    ctx.fillRect(0, 554, W, 12);
  }
  ctx.fillStyle = floorColor;
  ctx.fillRect(0, 820, W, 260);
  st(ctx, 4.5);
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(W, 820);
  ctx.stroke();
}

function drawRain(ctx, W, H, t, count = 65, color = "rgba(186,230,253,0.45)") {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < count; i++) {
    const x = ((i * 197 + t * 240) % (W + 200)) - 100;
    const y = ((i * 131 + t * 920) % (H + 160)) - 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 12, y + 36);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnow(ctx, W, H, t, count = 85) {
  ctx.save();
  ctx.fillStyle = "rgba(241,245,249,0.82)";
  for (let i = 0; i < count; i++) {
    const x = ((i * 163 + Math.sin(t * 1.4 + i) * 45 + t * 75) % (W + 80)) - 40;
    const y = ((i * 97 + t * (120 + (i % 5) * 35)) % (H + 60)) - 30;
    const r = 3 + (i % 4) * 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export const EXTRA_BACKGROUND_LIST = [
  { id: "supermarket_entrance", name: "Cửa kính siêu thị (nhìn ra ngoài)" },
  { id: "supermarket_storage", name: "Kho hàng phía sau siêu thị" },
  { id: "mall_atrium", name: "Sảnh trung tâm thương mại bỏ hoang" },
  { id: "underground_parking", name: "Hầm gửi xe tối" },
  { id: "convenience_store", name: "Cửa hàng tiện lợi đêm khuya" },
  { id: "school_classroom", name: "Lớp học bỏ hoang" },
  { id: "school_courtyard", name: "Sân trường đại học đêm" },
  { id: "dorm_room", name: "Phòng ký túc xá tầng cao" },
  { id: "office_floor", name: "Tầng văn phòng mất điện" },
  { id: "server_room", name: "Phòng máy chủ / Trạm điện" },
  { id: "subway_station", name: "Ga tàu điện ngầm tối" },
  { id: "subway_train_inside", name: "Bên trong toa tàu điện bị kẹt" },
  { id: "airport_terminal", name: "Sảnh sân bay đêm" },
  { id: "city_street_night", name: "Đường phố đêm đổ nát" },
  { id: "gas_station_night", name: "Cây xăng bỏ hoang giữa đêm" },
  { id: "highway_bridge", name: "Cầu vượt cao tốc kẹt xe" },
  { id: "apartment_hallway", name: "Hành lang chung cư tầng cao" },
  { id: "apartment_living", name: "Căn hộ chung cư kéo rèm" },
  { id: "rooftop_night", name: "Sân thượng tòa nhà đêm" },
  { id: "street_market", name: "Chợ dân sinh / Xe đẩy đêm" },
  { id: "hospital_ward", name: "Phòng bệnh viện ban đêm" },
  { id: "pharmacy_room", name: "Kho thuốc / Phòng y tế" },
  { id: "quarantine_checkpoint", name: "Chốt kiểm dịch quân đội" },
  { id: "underground_bunker", name: "Hầm trú ẩn kiên cố" },
  { id: "police_station", name: "Đồn cảnh sát / Phòng CCTV" },
  { id: "forest_night", name: "Rừng thông đêm sương mù" },
  { id: "riverbank_dusk", name: "Đường ven sông hoàng hôn" },
  { id: "snowstorm_street", name: "Đường phố bão tuyết" },
  { id: "flooded_street", name: "Đường phố ngập lũ lụt" },
  { id: "safe_zone_gate", name: "Cổng khu an toàn Đồi Thông" },
];

export function drawExtraBackground(ctx, bgId, opts = {}) {
  const W = 1920;
  const H = 1080;
  const { t = 0, roomLabel = "", floorLabel = "" } = opts;

  switch (bgId) {
    case "supermarket_entrance": {
      // Dark exterior parking lot seen through tall glass doors
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, W, 820);
      // Distant street lamps
      [420, 1480].forEach((lx) => {
        const g = ctx.createRadialGradient(lx, 260, 10, lx, 340, 260);
        g.addColorStop(0, "rgba(254,240,138,0.28)");
        g.addColorStop(1, "rgba(254,240,138,0)");
        ctx.fillStyle = g;
        ctx.fillRect(lx - 260, 80, 520, 520);
      });
      // Glass storefront panes
      ctx.fillStyle = "rgba(148,163,184,0.12)";
      ctx.fillRect(0, 140, W, 680);
      st(ctx, 8, "#334155");
      for (let x = 0; x <= W; x += 320) {
        ctx.beginPath();
        ctx.moveTo(x, 140);
        ctx.lineTo(x, 820);
        ctx.stroke();
      }
      // Cracked glass lines on center door
      st(ctx, 3, "rgba(226,232,240,0.55)");
      ctx.beginPath();
      ctx.moveTo(960, 420); ctx.lineTo(1040, 350);
      ctx.moveTo(960, 420); ctx.lineTo(880, 490);
      ctx.moveTo(960, 420); ctx.lineTo(1080, 460);
      ctx.stroke();
      // Header beam + floor
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, W, 140);
      ctx.fillStyle = "#272e38";
      ctx.fillRect(0, 820, W, 260);
      signBox(ctx, 720, 34, 480, 68, roomLabel || "CỬA CHÍNH SIÊU THỊ", "#b91c1c", "#fef08a", 30);
      vignette(ctx, W, H, 0.55);
      return true;
    }

    case "supermarket_storage": {
      basicRoom(ctx, W, H, "#2d3238", "#23272c", "#1b1f24");
      // Metal warehouse racks stacked with cardboard boxes
      for (let r = 0; r < 3; r++) {
        const rx = 110 + r * 610;
        st(ctx, 5, "#0f172a");
        ctx.fillStyle = "#475569";
        ctx.fillRect(rx, 170, 16, 650);
        ctx.fillRect(rx + 460, 170, 16, 650);
        for (let row = 0; row < 3; row++) {
          const ry = 340 + row * 190;
          ctx.fillStyle = "#64748b";
          ctx.fillRect(rx, ry, 476, 16);
          ctx.strokeRect(rx, ry, 476, 16);
          for (let b = 0; b < 3; b++) {
            ctx.fillStyle = b % 2 === 0 ? "#92623a" : "#7c512d";
            const bw = 128;
            const bh = 95 + ((b + row) % 2) * 28;
            ctx.fillRect(rx + 32 + b * 142, ry - bh, bw, bh);
            ctx.strokeRect(rx + 32 + b * 142, ry - bh, bw, bh);
          }
        }
      }
      signBox(ctx, 770, 52, 380, 58, roomLabel || "KHO HÀNG · CẤM VÀO", "#78350f", "#fde68a", 26);
      vignette(ctx, W, H, 0.62);
      return true;
    }

    case "mall_atrium": {
      ctx.fillStyle = "#161d29";
      ctx.fillRect(0, 0, W, H);
      // Glass skylight arches
      ctx.fillStyle = "#0b1324";
      ctx.beginPath();
      ctx.arc(960, 260, 760, Math.PI, Math.PI * 2);
      ctx.fill();
      st(ctx, 5, "#334155");
      ctx.stroke();
      // 2nd floor balcony deck
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 360, W, 42);
      ctx.strokeRect(0, 360, W, 42);
      // Dead escalator diagonal
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.moveTo(520, 360); ctx.lineTo(1180, 820); ctx.lineTo(1060, 820); ctx.lineTo(400, 360);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ground floor
      ctx.fillStyle = "#26303d";
      ctx.fillRect(0, 820, W, 260);
      st(ctx, 4.5);
      ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      signBox(ctx, 730, 120, 460, 58, roomLabel || "TRUNG TÂM THƯƠNG MẠI", "#1e293b", "#93c5fd", 26);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "underground_parking": {
      basicRoom(ctx, W, H, "#232629", "#2a2d31", "#1d2024");
      // Heavy concrete pillars with yellow/black hazard stripes
      [260, 920, 1580].forEach((px) => {
        ctx.fillStyle = "#475569";
        st(ctx, 4.5);
        ctx.fillRect(px, 0, 120, 820);
        ctx.strokeRect(px, 0, 120, 820);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(px, 560, 120, 120);
        ctx.fillStyle = "#0f172a";
        for (let s = 0; s < 4; s++) {
          ctx.fillRect(px + s * 32, 560, 14, 120);
        }
        ctx.strokeRect(px, 560, 120, 120);
      });
      // Parked abandoned car silhouette
      ctx.fillStyle = "#1e293b";
      st(ctx, 4.5);
      ctx.fillRect(470, 680, 340, 100);
      ctx.strokeRect(470, 680, 340, 100);
      ctx.beginPath();
      ctx.moveTo(520, 680); ctx.lineTo(565, 610); ctx.lineTo(725, 610); ctx.lineTo(770, 680);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#090b10";
      ctx.beginPath(); ctx.arc(540, 785, 36, 0, Math.PI * 2); ctx.arc(740, 785, 36, 0, Math.PI * 2); ctx.fill();
      signBox(ctx, 1140, 130, 310, 58, floorLabel || "HẦM B2 · KHU C", "#ca8a04", "#090b10", 28);
      vignette(ctx, W, H, 0.66);
      return true;
    }

    case "convenience_store": {
      basicRoom(ctx, W, H, "#1e293b", "#172030", "#27303f", "#16a34a");
      // Refrigerated drink coolers along back wall
      for (let i = 0; i < 4; i++) {
        const cx = 140 + i * 330;
        ctx.fillStyle = "#0f172a";
        st(ctx, 4.5);
        ctx.fillRect(cx, 210, 290, 610);
        ctx.strokeRect(cx, 210, 290, 610);
        ctx.fillStyle = "rgba(56,189,248,0.14)";
        ctx.fillRect(cx + 16, 230, 258, 420);
        for (let r = 0; r < 4; r++) {
          ctx.fillStyle = "#334155";
          ctx.fillRect(cx + 16, 320 + r * 95, 258, 10);
        }
      }
      // Checkout counter right
      ctx.fillStyle = "#334155";
      ctx.fillRect(1500, 620, 360, 200);
      ctx.strokeRect(1500, 620, 360, 200);
      signBox(ctx, 730, 68, 460, 62, roomLabel || "CỬA HÀNG TIỆN LỢI 24/7", "#15803d", "#fef08a", 28);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "school_classroom": {
      basicRoom(ctx, W, H, "#454a42", "#353932", "#262825");
      // Big dark-green chalkboard
      ctx.fillStyle = "#143829";
      st(ctx, 8, "#5c3d24");
      ctx.fillRect(360, 170, 1200, 360);
      ctx.strokeRect(360, 170, 1200, 360);
      ctx.fillStyle = "rgba(241,245,249,0.5)";
      ctx.font = "700 32px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(roomLabel || "KHÔNG RA KHỎI LỚP · ĐỢI CỨU HỘ", 960, 330);
      // Overturned desks
      [260, 760, 1340].forEach((dx, i) => {
        ctx.save();
        ctx.translate(dx, 760);
        ctx.rotate(i === 1 ? 0.14 : 0);
        ctx.fillStyle = "#6b4c30";
        st(ctx, 4);
        ctx.fillRect(-110, -40, 220, 24);
        ctx.strokeRect(-110, -40, 220, 24);
        ctx.fillRect(-95, -16, 16, 76);
        ctx.fillRect(79, -16, 16, 76);
        ctx.restore();
      });
      vignette(ctx, W, H, 0.54);
      return true;
    }

    case "school_courtyard": {
      const sky = ctx.createLinearGradient(0, 0, 0, 760);
      sky.addColorStop(0, "#090f1d"); sky.addColorStop(1, "#1e293b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 760);
      // Campus building facade
      ctx.fillStyle = "#2b3544";
      st(ctx, 4.5);
      ctx.fillRect(140, 210, 1640, 550);
      ctx.strokeRect(140, 210, 1640, 550);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 8; col++) {
          const lit = (row * 7 + col * 5) % 9 === 0;
          ctx.fillStyle = lit ? "rgba(253,224,71,0.68)" : "#0f172a";
          ctx.fillRect(210 + col * 190, 260 + row * 145, 130, 86);
          ctx.strokeRect(210 + col * 190, 260 + row * 145, 130, 86);
        }
      }
      // Courtyard ground
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(0, 760, W, 320);
      st(ctx, 4.5); ctx.beginPath(); ctx.moveTo(0, 760); ctx.lineTo(W, 760); ctx.stroke();
      signBox(ctx, 730, 135, 460, 58, roomLabel || "SÂN TRƯỜNG ĐẠI HỌC", "#1e3a8a", "#f8fafc", 28);
      vignette(ctx, W, H, 0.5);
      return true;
    }

    case "dorm_room": {
      basicRoom(ctx, W, H, "#3b4252", "#2e3440", "#222630");
      // Night window left
      ctx.fillStyle = "#0b132b";
      st(ctx, 6);
      ctx.fillRect(120, 170, 360, 340);
      ctx.strokeRect(120, 170, 360, 340);
      // Bunk bed right
      ctx.fillStyle = "#475569";
      st(ctx, 5);
      ctx.fillRect(1240, 240, 22, 580);
      ctx.fillRect(1780, 240, 22, 580);
      ctx.fillRect(1240, 420, 562, 26);
      ctx.fillRect(1240, 700, 562, 26);
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(1264, 382, 514, 38);
      ctx.fillStyle = "#0f766e";
      ctx.fillRect(1264, 662, 514, 38);
      signBox(ctx, 680, 85, 360, 54, roomLabel || "PHÒNG KTX 504", "#334155", "#f8fafc", 25);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "office_floor": {
      basicRoom(ctx, W, H, "#27303f", "#1e2633", "#181e28");
      // Cubicle desks + dark monitors
      for (let i = 0; i < 3; i++) {
        const cx = 140 + i * 580;
        ctx.fillStyle = "#334155";
        st(ctx, 4);
        ctx.fillRect(cx, 540, 460, 280);
        ctx.strokeRect(cx, 540, 460, 280);
        // Monitor
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(cx + 150, 430, 160, 100);
        ctx.strokeRect(cx + 150, 430, 160, 100);
        ctx.fillStyle = i === 1 && Math.sin(t * 6) > 0 ? "rgba(56,189,248,0.45)" : "#0b1120";
        ctx.fillRect(cx + 162, 442, 136, 76);
      }
      signBox(ctx, 760, 82, 400, 56, floorLabel || "TẦNG 14 · KHU VĂN PHÒNG", "#1e293b", "#e2e8f0", 24);
      vignette(ctx, W, H, 0.58);
      return true;
    }

    case "server_room": {
      basicRoom(ctx, W, H, "#111827", "#0f172a", "#0b1120");
      for (let i = 0; i < 5; i++) {
        const rx = 140 + i * 335;
        ctx.fillStyle = "#1e293b";
        st(ctx, 4.5);
        ctx.fillRect(rx, 170, 260, 650);
        ctx.strokeRect(rx, 170, 260, 650);
        for (let u = 0; u < 9; u++) {
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(rx + 20, 200 + u * 64, 220, 44);
          const blink = Math.sin(t * 7 + i * 2 + u) > 0;
          ctx.fillStyle = u % 3 === 0 ? (blink ? "#ef4444" : "#7f1d1d") : (blink ? "#22c55e" : "#14532d");
          ctx.beginPath();
          ctx.arc(rx + 215, 222 + u * 64, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      signBox(ctx, 730, 56, 460, 58, roomLabel || "PHÒNG MÁY PHÁT ĐIỆN", "#991b1b", "#fef08a", 26);
      vignette(ctx, W, H, 0.52);
      return true;
    }

    case "subway_station": {
      ctx.fillStyle = "#1e252c";
      ctx.fillRect(0, 0, W, 680);
      // Tiled tunnel wall + line band
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(0, 340, W, 42);
      // Dark track pit below platform
      ctx.fillStyle = "#0b0f14";
      ctx.fillRect(0, 820, W, 260);
      // Platform edge with yellow warning strip
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 680, W, 140);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(0, 800, W, 22);
      st(ctx, 4.5);
      ctx.beginPath(); ctx.moveTo(0, 820); ctx.lineTo(W, 820); ctx.stroke();
      // Pillars
      [340, 960, 1580].forEach((px) => {
        ctx.fillStyle = "#475569";
        ctx.fillRect(px - 36, 0, 72, 740);
        ctx.strokeRect(px - 36, 0, 72, 740);
      });
      signBox(ctx, 720, 140, 480, 70, roomLabel || "GA TÀU ĐIỆN NGẦM · TUYẾN 1", "#0f172a", "#38bdf8", 28);
      vignette(ctx, W, H, 0.62);
      return true;
    }

    case "subway_train_inside": {
      basicRoom(ctx, W, H, "#334155", "#273244", "#1e293b");
      // Train windows along wall
      for (let i = 0; i < 4; i++) {
        const wx = 120 + i * 440;
        ctx.fillStyle = "#070b12";
        st(ctx, 6);
        ctx.fillRect(wx, 210, 360, 280);
        ctx.strokeRect(wx, 210, 360, 280);
      }
      // Hanging grab straps
      st(ctx, 5, "#94a3b8");
      ctx.beginPath(); ctx.moveTo(0, 145); ctx.lineTo(W, 145); ctx.stroke();
      for (let x = 220; x < W; x += 260) {
        const swing = Math.sin(t * 2.5 + x) * 10;
        ctx.beginPath(); ctx.moveTo(x, 145); ctx.lineTo(x + swing, 245); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + swing, 260, 16, 0, Math.PI * 2); ctx.stroke();
      }
      // Side benches
      ctx.fillStyle = "#1d4ed8";
      st(ctx, 4.5);
      ctx.fillRect(80, 680, 760, 140); ctx.strokeRect(80, 680, 760, 140);
      ctx.fillRect(1080, 680, 760, 140); ctx.strokeRect(1080, 680, 760, 140);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "airport_terminal": {
      const sky = ctx.createLinearGradient(0, 0, 0, 620);
      sky.addColorStop(0, "#0b132b"); sky.addColorStop(1, "#1e3a5f");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 620);
      // Slanted terminal glass pillars
      st(ctx, 10, "#334155");
      for (let x = 140; x < W; x += 340) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 60, 620); ctx.stroke();
      }
      // Floor
      ctx.fillStyle = "#26313f";
      ctx.fillRect(0, 620, W, 460);
      st(ctx, 4.5); ctx.beginPath(); ctx.moveTo(0, 620); ctx.lineTo(W, 620); ctx.stroke();
      // Flight departures board (ALL CANCELLED)
      ctx.fillStyle = "#090d16";
      st(ctx, 5, "#475569");
      ctx.fillRect(620, 140, 680, 240);
      ctx.strokeRect(620, 140, 680, 240);
      ctx.fillStyle = "#facc15";
      ctx.font = "900 30px 'Consolas', monospace";
      ctx.textAlign = "center";
      ctx.fillText(roomLabel || "SÂN BAY TÂN SƠN NHẤT · CỔNG B4", 960, 195);
      ctx.fillStyle = "#ef4444";
      ctx.font = "900 34px 'Consolas', monospace";
      ctx.fillText("TẤT CẢ CHUYẾN BAY ĐÃ HỦY", 960, 270);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 24px 'Consolas', monospace";
      ctx.fillText("LỆNH PHONG TỎA KHẨN CẤP", 960, 330);
      vignette(ctx, W, H, 0.5);
      return true;
    }

    case "city_street_night": {
      const sky = ctx.createLinearGradient(0, 0, 0, 740);
      sky.addColorStop(0, "#080b14"); sky.addColorStop(0.7, "#1e1b2e"); sky.addColorStop(1, "#451a1a");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 740);
      // City silhouette
      [[60, 240, 210, 500], [300, 160, 250, 580], [620, 290, 200, 450], [1140, 200, 260, 540], [1460, 140, 320, 600]].forEach(([x, y, w, h]) => {
        ctx.fillStyle = "#111827";
        ctx.fillRect(x, y, w, h);
        st(ctx, 3); ctx.strokeRect(x, y, w, h);
      });
      // Distant burning glow
      const fire = ctx.createRadialGradient(960, 720, 20, 960, 720, 340);
      fire.addColorStop(0, `rgba(249,115,22,${0.48 + Math.sin(t * 7) * 0.08})`);
      fire.addColorStop(1, "rgba(249,115,22,0)");
      ctx.fillStyle = fire; ctx.fillRect(600, 360, 720, 420);
      // Asphalt road
      ctx.fillStyle = "#1f242c";
      ctx.fillRect(0, 740, W, 340);
      st(ctx, 4.5); ctx.beginPath(); ctx.moveTo(0, 740); ctx.lineTo(W, 740); ctx.stroke();
      ctx.fillStyle = "#facc15";
      for (let x = 80; x < W; x += 240) ctx.fillRect(x, 910, 120, 16);
      vignette(ctx, W, H, 0.5);
      return true;
    }

    case "gas_station_night": {
      ctx.fillStyle = "#0b1120";
      ctx.fillRect(0, 0, W, 820);
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(0, 820, W, 260);
      // Canopy roof
      ctx.fillStyle = "#b91c1c";
      st(ctx, 5);
      ctx.fillRect(180, 170, 1560, 110);
      ctx.strokeRect(180, 170, 1560, 110);
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 44px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(roomLabel || "TRẠM XĂNG DẦU · MỞ CỬA 24H", 960, 240);
      // Pillars + fuel pumps
      [420, 1420].forEach((px) => {
        ctx.fillStyle = "#475569";
        ctx.fillRect(px, 280, 66, 540);
        ctx.strokeRect(px, 280, 66, 540);
      });
      [680, 1100].forEach((fx) => {
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(fx, 560, 130, 260);
        ctx.strokeRect(fx, 560, 130, 260);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(fx + 20, 595, 90, 64);
      });
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "highway_bridge": {
      const sky = ctx.createLinearGradient(0, 0, 0, 680);
      sky.addColorStop(0, "#0f172a"); sky.addColorStop(1, "#334155");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 680);
      // Bridge cables
      st(ctx, 5, "#475569");
      for (let i = 0; i < 8; i++) {
        ctx.beginPath(); ctx.moveTo(960, 80); ctx.lineTo(140 + i * 235, 680); ctx.stroke();
      }
      ctx.fillStyle = "#334155";
      ctx.fillRect(920, 60, 80, 620);
      // Roadway & guardrail
      ctx.fillStyle = "#27272a";
      ctx.fillRect(0, 680, W, 400);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(0, 650, W, 34);
      st(ctx, 4.5); ctx.strokeRect(0, 650, W, 34);
      // Jammed abandoned cars
      [180, 620, 1320].forEach((cx, i) => {
        ctx.fillStyle = ["#334155", "#7f1d1d", "#1e3a8a"][i];
        ctx.fillRect(cx, 690, 270, 92); ctx.strokeRect(cx, 690, 270, 92);
      });
      vignette(ctx, W, H, 0.45);
      return true;
    }

    case "apartment_hallway": {
      basicRoom(ctx, W, H, "#44403c", "#34312e", "#262321");
      // Row of apartment doors + elevator doors in center
      [160, 1520].forEach((dx, i) => {
        ctx.fillStyle = "#5c3d24";
        st(ctx, 4.5);
        ctx.fillRect(dx, 390, 200, 430);
        ctx.strokeRect(dx, 390, 200, 430);
        signBox(ctx, dx + 30, 330, 140, 42, i === 0 ? "P.2104" : "P.2105", "#1e293b", "#f8fafc", 22);
      });
      // Closed steel elevator doors in center
      ctx.fillStyle = "#64748b";
      st(ctx, 5);
      ctx.fillRect(790, 370, 340, 450);
      ctx.strokeRect(790, 370, 340, 450);
      ctx.beginPath(); ctx.moveTo(960, 370); ctx.lineTo(960, 820); ctx.stroke();
      signBox(ctx, 845, 290, 230, 52, floorLabel || "TẦNG 21 · HỎNG", "#991b1b", "#fef08a", 24);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "apartment_living": {
      basicRoom(ctx, W, H, "#3e3a35", "#2f2c28", "#24201c");
      // Large curtained window
      ctx.fillStyle = "#0b132b";
      st(ctx, 5);
      ctx.fillRect(620, 170, 680, 380);
      ctx.strokeRect(620, 170, 680, 380);
      ctx.fillStyle = "#7c2d12";
      ctx.fillRect(610, 160, 130, 420); ctx.strokeRect(610, 160, 130, 420);
      ctx.fillRect(1180, 160, 130, 420); ctx.strokeRect(1180, 160, 130, 420);
      // Sofa
      ctx.fillStyle = "#334155";
      ctx.fillRect(160, 650, 460, 170); ctx.strokeRect(160, 650, 460, 170);
      // Coffee table
      ctx.fillStyle = "#5c3d24";
      ctx.fillRect(1280, 710, 420, 110); ctx.strokeRect(1280, 710, 420, 110);
      vignette(ctx, W, H, 0.54);
      return true;
    }

    case "rooftop_night": {
      const sky = ctx.createLinearGradient(0, 0, 0, 800);
      sky.addColorStop(0, "#050914"); sky.addColorStop(1, "#1e293b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 800);
      // Moon
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath(); ctx.arc(1620, 190, 52, 0, Math.PI * 2); ctx.fill();
      // Distant helicopter searchlight sweep
      const sweep = Math.sin(t * 0.9) * 180;
      const beam = ctx.createLinearGradient(420, 180, 420 + sweep, 780);
      beam.addColorStop(0, "rgba(254,249,195,0.34)");
      beam.addColorStop(1, "rgba(254,249,195,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(410, 180); ctx.lineTo(430, 180); ctx.lineTo(540 + sweep, 780); ctx.lineTo(290 + sweep, 780);
      ctx.closePath(); ctx.fill();
      // Concrete rooftop parapet & floor
      ctx.fillStyle = "#334155";
      st(ctx, 5);
      ctx.fillRect(0, 710, W, 110); ctx.strokeRect(0, 710, W, 110);
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(0, 820, W, 260);
      // Rooftop water tank
      ctx.fillStyle = "#475569";
      ctx.fillRect(1420, 420, 260, 290); ctx.strokeRect(1420, 420, 260, 290);
      vignette(ctx, W, H, 0.48);
      return true;
    }

    case "street_market": {
      ctx.fillStyle = "#161d2b";
      ctx.fillRect(0, 0, W, 820);
      ctx.fillStyle = "#262a30";
      ctx.fillRect(0, 820, W, 260);
      // Market awning + food cart
      ctx.fillStyle = "#b91c1c";
      st(ctx, 4.5);
      ctx.fillRect(260, 250, 620, 84); ctx.strokeRect(260, 250, 620, 84);
      ctx.fillStyle = "#475569";
      ctx.fillRect(340, 560, 440, 260); ctx.strokeRect(340, 560, 440, 260);
      signBox(ctx, 360, 490, 400, 64, roomLabel || "CHỢ PHƯỜNG · BÚN RIÊU", "#facc15", "#090b10", 28);
      // Warm hanging bulb glow
      const bulb = ctx.createRadialGradient(560, 380, 10, 560, 420, 340);
      bulb.addColorStop(0, "rgba(253,224,71,0.34)");
      bulb.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = bulb; ctx.fillRect(200, 200, 720, 580);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "hospital_ward": {
      basicRoom(ctx, W, H, "#2d3b42", "#222f35", "#1a2328", "#0d9488");
      // Hospital bed + IV stand + flatline monitor
      ctx.fillStyle = "#cbd5e1";
      st(ctx, 4.5);
      ctx.fillRect(1080, 650, 580, 72); ctx.strokeRect(1080, 650, 580, 72);
      ctx.fillStyle = "#334155";
      ctx.fillRect(1080, 560, 24, 260); ctx.fillRect(1636, 610, 24, 210);
      // Heart monitor flatline
      ctx.fillStyle = "#090d16";
      ctx.fillRect(1380, 350, 220, 140); ctx.strokeRect(1380, 350, 220, 140);
      st(ctx, 4, "#22c55e");
      ctx.beginPath(); ctx.moveTo(1396, 420); ctx.lineTo(1584, 420); ctx.stroke();
      signBox(ctx, 210, 160, 380, 58, roomLabel || "PHÒNG BỆNH 302", "#0f766e", "#f8fafc", 26);
      vignette(ctx, W, H, 0.58);
      return true;
    }

    case "pharmacy_room": {
      basicRoom(ctx, W, H, "#334155", "#273444", "#1e293b", "#ef4444");
      for (let i = 0; i < 3; i++) {
        const cx = 160 + i * 560;
        ctx.fillStyle = "#e2e8f0";
        st(ctx, 4.5);
        ctx.fillRect(cx, 220, 440, 600);
        ctx.strokeRect(cx, 220, 440, 600);
        for (let r = 0; r < 4; r++) {
          ctx.fillStyle = "#94a3b8";
          ctx.fillRect(cx + 12, 340 + r * 115, 416, 12);
        }
      }
      // Red cross sign center
      signBox(ctx, 730, 82, 460, 64, roomLabel || "✚ KHO THUỐC & Y TẾ", "#dc2626", "#ffffff", 28);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "quarantine_checkpoint": {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, W, 760);
      ctx.fillStyle = "#27272a";
      ctx.fillRect(0, 760, W, 320);
      // Floodlight cones
      [360, 1560].forEach((lx) => {
        const g = ctx.createLinearGradient(lx, 180, lx, 820);
        g.addColorStop(0, "rgba(254,249,195,0.34)");
        g.addColorStop(1, "rgba(254,249,195,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(lx - 40, 180); ctx.lineTo(lx + 40, 180); ctx.lineTo(lx + 260, 820); ctx.lineTo(lx - 260, 820); ctx.closePath(); ctx.fill();
      });
      // Concrete Jersey barriers
      for (let x = 100; x < W; x += 360) {
        ctx.fillStyle = "#64748b";
        st(ctx, 4.5);
        ctx.fillRect(x, 660, 300, 110); ctx.strokeRect(x, 660, 300, 110);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(x + 20, 685, 260, 26);
      }
      signBox(ctx, 640, 130, 640, 72, roomLabel || "KHU VỰC CÁCH LY · QUÂN ĐỘI", "#ca8a04", "#090b10", 30);
      vignette(ctx, W, H, 0.5);
      return true;
    }

    case "underground_bunker": {
      basicRoom(ctx, W, H, "#292d30", "#1f2225", "#17191c");
      // Heavy round steel blast door
      ctx.fillStyle = "#475569";
      st(ctx, 8, "#0b0d12");
      ctx.beginPath(); ctx.arc(1460, 560, 240, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.arc(1460, 560, 180, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Wheel lock
      st(ctx, 8, "#f59e0b");
      ctx.beginPath(); ctx.arc(1460, 560, 62, 0, Math.PI * 2); ctx.stroke();
      // Warm single ceiling bulb
      const g = ctx.createRadialGradient(640, 220, 15, 640, 420, 520);
      g.addColorStop(0, "rgba(253,224,71,0.28)");
      g.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = g; ctx.fillRect(100, 80, 1100, 820);
      signBox(ctx, 210, 130, 440, 62, roomLabel || "HẦM TRÚ ẨN SỐ 07", "#78350f", "#fef08a", 28);
      vignette(ctx, W, H, 0.6);
      return true;
    }

    case "police_station": {
      basicRoom(ctx, W, H, "#1e293b", "#172033", "#0f172a", "#2563eb");
      // Bank of 6 CCTV screens
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const sx = 460 + c * 340;
          const sy = 170 + r * 200;
          ctx.fillStyle = "#090d16";
          st(ctx, 5);
          ctx.fillRect(sx, sy, 300, 170); ctx.strokeRect(sx, sy, 300, 170);
          ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(34,197,94,0.18)" : "rgba(56,189,248,0.14)";
          ctx.fillRect(sx + 12, sy + 12, 276, 146);
          ctx.fillStyle = "#4ade80";
          ctx.font = "700 20px 'Consolas', monospace";
          ctx.textAlign = "left";
          ctx.fillText(`CAM 0${r * 3 + c + 1} ● REC`, sx + 22, sy + 40);
        }
      }
      signBox(ctx, 730, 68, 460, 56, roomLabel || "PHÒNG TRỰC AN NINH · CCTV", "#1d4ed8", "#ffffff", 25);
      vignette(ctx, W, H, 0.56);
      return true;
    }

    case "forest_night": {
      const sky = ctx.createLinearGradient(0, 0, 0, 820);
      sky.addColorStop(0, "#060b14"); sky.addColorStop(1, "#172936");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 820);
      // Pine trees silhouettes
      for (let i = 0; i < 12; i++) {
        const tx = 80 + i * 165;
        const th = 360 + (i % 3) * 90;
        ctx.fillStyle = i % 2 === 0 ? "#0d1b22" : "#13262f";
        ctx.beginPath();
        ctx.moveTo(tx, 820 - th); ctx.lineTo(tx - 95, 820); ctx.lineTo(tx + 95, 820);
        ctx.closePath(); ctx.fill();
      }
      // Misty ground
      ctx.fillStyle = "#13201b";
      ctx.fillRect(0, 820, W, 260);
      const mist = ctx.createLinearGradient(0, 680, 0, 880);
      mist.addColorStop(0, "rgba(203,213,225,0)");
      mist.addColorStop(0.5, "rgba(203,213,225,0.14)");
      mist.addColorStop(1, "rgba(203,213,225,0)");
      ctx.fillStyle = mist; ctx.fillRect(0, 680, W, 200);
      vignette(ctx, W, H, 0.54);
      return true;
    }

    case "riverbank_dusk": {
      const sky = ctx.createLinearGradient(0, 0, 0, 560);
      sky.addColorStop(0, "#1e1b4b"); sky.addColorStop(0.6, "#7c2d12"); sky.addColorStop(1, "#f59e0b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 560);
      // Shimmering river
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(0, 560, W, 220);
      ctx.fillStyle = "rgba(251,191,36,0.28)";
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(200 + ((i * 190 + t * 40) % 1500), 590 + (i % 4) * 38, 120, 6);
      }
      // Riverside road embankment
      ctx.fillStyle = "#27272a";
      ctx.fillRect(0, 780, W, 300);
      st(ctx, 5); ctx.beginPath(); ctx.moveTo(0, 780); ctx.lineTo(W, 780); ctx.stroke();
      vignette(ctx, W, H, 0.42);
      return true;
    }

    case "snowstorm_street": {
      const sky = ctx.createLinearGradient(0, 0, 0, 780);
      sky.addColorStop(0, "#1e293b"); sky.addColorStop(1, "#64748b");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 780);
      // Snow-covered buildings
      [[100, 260, 260, 520], [430, 190, 300, 590], [1180, 220, 290, 560], [1540, 270, 280, 510]].forEach(([x, y, w, h]) => {
        ctx.fillStyle = "#334155";
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(x - 6, y - 10, w + 12, 24);
      });
      // Snow ground
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(0, 780, W, 300);
      st(ctx, 4.5, "#334155"); ctx.beginPath(); ctx.moveTo(0, 780); ctx.lineTo(W, 780); ctx.stroke();
      drawSnow(ctx, W, H, t, 95);
      vignette(ctx, W, H, 0.36);
      return true;
    }

    case "flooded_street": {
      const sky = ctx.createLinearGradient(0, 0, 0, 720);
      sky.addColorStop(0, "#0f172a"); sky.addColorStop(1, "#334155");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 720);
      // Shop fronts half submerged
      [120, 620, 1180].forEach((bx) => {
        ctx.fillStyle = "#1e293b";
        st(ctx, 4.5);
        ctx.fillRect(bx, 240, 420, 520); ctx.strokeRect(bx, 240, 420, 520);
      });
      // Rising flood water with ripples
      ctx.fillStyle = "rgba(15, 76, 92, 0.88)";
      ctx.fillRect(0, 740, W, 340);
      st(ctx, 4, "#38bdf8");
      for (let i = 0; i < 9; i++) {
        const wx = ((i * 230 + t * 55) % (W + 160)) - 80;
        const wy = 780 + (i % 4) * 65;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 110, wy); ctx.stroke();
      }
      drawRain(ctx, W, H, t, 85);
      vignette(ctx, W, H, 0.45);
      return true;
    }

    case "safe_zone_gate": {
      const sky = ctx.createLinearGradient(0, 0, 0, 780);
      sky.addColorStop(0, "#0b192c"); sky.addColorStop(0.7, "#1e3a5f"); sky.addColorStop(1, "#14532d");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 780);
      // Tall fortified perimeter wall + watchtowers
      ctx.fillStyle = "#334155";
      st(ctx, 5);
      ctx.fillRect(0, 420, W, 380); ctx.strokeRect(0, 420, W, 380);
      // Open illuminated safe gate center
      ctx.fillStyle = "#14532d";
      ctx.fillRect(680, 440, 560, 360); ctx.strokeRect(680, 440, 560, 360);
      const glow = ctx.createRadialGradient(960, 620, 30, 960, 620, 360);
      glow.addColorStop(0, "rgba(74,222,128,0.42)");
      glow.addColorStop(1, "rgba(74,222,128,0)");
      ctx.fillStyle = glow; ctx.fillRect(580, 260, 760, 560);
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(0, 800, W, 280);
      signBox(ctx, 640, 320, 640, 84, roomLabel || "KHU AN TOÀN · ĐỒI THÔNG", "#15803d", "#fef08a", 34);
      vignette(ctx, W, H, 0.42);
      return true;
    }

    default:
      return false;
  }
}
