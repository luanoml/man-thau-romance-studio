/**
 * survival-studio · engine/characters-romance.js
 * Refined 2D Manhua / Visual Novel Romance Character Renderer (pure Canvas 2D).
 * Designed specifically for Vietnamese 2D Ngon Tinh storytelling:
 * - Graceful slender anime/manhua proportions & soft dark-plum lineart (#2a1826)
 * - Glossy multi-tone eyes with specular catchlights, delicate eyelashes, rosy blush & expressive lips
 * - Layered flowing hair (back waves + front bangs + silk shine highlights) with gentle wind sway
 * - Tailored CEO suits, elegant evening gowns, stylish trench coats & soft cel-shading
 */

function rr(ctx, x, y, w, h, r) {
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

function shadeHex(hex, amt) {
  if (!hex || typeof hex !== "string" || !hex.startsWith("#") || hex.length < 7) return "#1e1b2e";
  const n = parseInt(hex.slice(1, 7), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function lineStyle(ctx, w = 2.6, color = "#2a1826") {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

function isFemaleSpec(cfg) {
  if (cfg.gender === "female") return true;
  if (cfg.gender === "male") return false;
  if (["long_wavy", "ponytail", "bob", "ancient_bun", "twin_braids", "high_bun_ribbon", "silver_long"].includes(cfg.hairStyle)) return true;
  if (["evening_dress", "skirt_top", "hanfu_female", "medieval_gown", "cardigan_dress", "school_uniform"].includes(cfg.outfitStyle)) return true;
  return false;
}

export function drawRomanceCharacter(ctx, spec = {}, opts = {}) {
  const cfg = {
    skinColor: "#fde6d8",
    hairColor: "#1f1724",
    hairStyle: "short_spiky",
    topColor: "#1e293b",
    accentColor: "#f472b6",
    bottomColor: "#0f172a",
    shoeColor: "#18181b",
    outfitStyle: "suit",
    eyeColor: "",
    ...spec,
  };

  const {
    x = 960,
    y = 880,
    scale = 1.2,
    facing = 1,
    pose = "idle",
    expression = "calm",
    speaking = false,
    prop = "none",
    customPropImg = null,
    t = 0,
  } = opts;

  const female = isFemaleSpec(cfg);
  const ink = "#2a1826";
  const hairDark = shadeHex(cfg.hairColor, -24);
  const hairLight = shadeHex(cfg.hairColor, 42);
  const topDark = shadeHex(cfg.topColor, -26);
  const topLight = shadeHex(cfg.topColor, 24);
  const skinShadow = shadeHex(cfg.skinColor, -20);
  const eyeHex = cfg.eyeColor || (female ? "#7c2d4a" : "#1e3a5f");

  // Graceful subtle motion
  let walkSpeed = 1.8;
  let stride = 0;
  let bodyLean = 0;
  let crouchDrop = 0;
  let bob = Math.sin(t * 1.9) * 1.6;
  if (pose === "walk") {
    walkSpeed = 5.4;
    stride = 19;
    bodyLean = 0.04;
    bob = Math.abs(Math.sin(t * walkSpeed)) * -4.2;
  } else if (pose === "run") {
    walkSpeed = 9.5;
    stride = 28;
    bodyLean = 0.14;
    bob = Math.abs(Math.sin(t * walkSpeed)) * -8;
  } else if (pose === "crouch") {
    crouchDrop = 38;
    bodyLean = 0.12;
  } else if (pose === "fallen") {
    crouchDrop = 62;
    bodyLean = -0.22;
  } else if (pose === "point") {
    bodyLean = 0.03;
  }

  const phase = t * walkSpeed;
  const legA = Math.sin(phase) * stride;
  const legB = Math.sin(phase + Math.PI) * stride;
  const armSwing = Math.sin(phase + Math.PI) * (stride * 0.5);
  const hairSway = Math.sin(t * 2.1 + x * 0.01) * 4.5;

  const heightScale = female ? 0.96 : 1.05;
  const hipY = -98 * heightScale + crouchDrop + bob;
  const waistY = hipY - 26 * heightScale;
  const shoulderY = hipY - 76 * heightScale;
  const headY = shoulderY - 38;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  // Soft romantic ambient rim glow behind silhouette
  const glow = ctx.createRadialGradient(0, shoulderY, 12, 0, shoulderY, 125);
  glow.addColorStop(0, "rgba(255, 228, 240, 0.22)");
  glow.addColorStop(1, "rgba(255, 228, 240, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, shoulderY, 125, 0, Math.PI * 2);
  ctx.fill();

  // Soft ground shadow
  if (pose !== "closeup") {
    ctx.fillStyle = "rgba(18, 8, 24, 0.26)";
    ctx.beginPath();
    ctx.ellipse(0, 2, female ? 28 : 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Back flowing hair layer (drawn behind body for long female hairstyles & ancient/silver styles)
  if ((female && ["long_wavy", "ponytail", "bob", "ancient_bun", "twin_braids", "high_bun_ribbon", "silver_long"].includes(cfg.hairStyle)) || cfg.hairStyle === "ancient_crown" || cfg.hairStyle === "silver_long") {
    ctx.save();
    ctx.translate(0, headY);
    ctx.rotate(bodyLean * 0.5);
    lineStyle(ctx, 2.4, ink);
    const hGrad = ctx.createLinearGradient(-30, -20, 20, 120);
    hGrad.addColorStop(0, cfg.hairColor);
    hGrad.addColorStop(1, hairDark);
    ctx.fillStyle = hGrad;

    if (cfg.hairStyle === "twin_braids") {
      // Cute twin braids hanging down each shoulder with little ribbon ties
      [[-24, 10], [20, 12]].forEach(([bx, by], bi) => {
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.ellipse(bx + (bi === 0 ? -k * 1.4 : k * 1.2) + hairSway * 0.25, by + k * 18, 9.5 - k * 0.6, 11, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = cfg.accentColor || "#f472b6";
        ctx.beginPath(); ctx.arc(bx + (bi === 0 ? -6 : 5) + hairSway * 0.25, by + 84, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = hGrad;
      });
    } else if (cfg.hairStyle === "high_bun_ribbon") {
      ctx.beginPath(); ctx.arc(-4, -44, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cfg.accentColor || "#fb7185";
      ctx.beginPath(); ctx.ellipse(-16, -42, 10, 6, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(8, -42, 10, 6, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Short neck wisps
      ctx.fillStyle = hGrad;
      ctx.beginPath(); ctx.moveTo(-24, -10); ctx.quadraticCurveTo(-30, 16, -18, 30); ctx.lineTo(14, 24); ctx.quadraticCurveTo(22, 6, 18, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (cfg.hairStyle === "long_wavy" || cfg.hairStyle === "ancient_bun" || cfg.hairStyle === "ancient_crown" || cfg.hairStyle === "silver_long") {
      ctx.beginPath();
      ctx.moveTo(-26, -16);
      ctx.bezierCurveTo(-48, 26, -42 + hairSway, 78, -36 + hairSway * 1.2, 128);
      ctx.quadraticCurveTo(-12 + hairSway, 144, 6 + hairSway * 0.7, 130);
      ctx.bezierCurveTo(22 + hairSway * 0.5, 92, 24, 34, 18, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Secondary inner wave highlight
      ctx.strokeStyle = hairLight;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-28, 18);
      ctx.bezierCurveTo(-36 + hairSway * 0.6, 56, -24 + hairSway, 94, -22 + hairSway, 118);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (cfg.hairStyle === "ponytail") {
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.bezierCurveTo(-54, -4, -56 + hairSway, 54, -36 + hairSway * 1.2, 102);
      ctx.quadraticCurveTo(-18 + hairSway, 82, -16, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Silk ribbon tie
      ctx.fillStyle = cfg.accentColor || "#f472b6";
      ctx.beginPath();
      ctx.ellipse(-24, -14, 7, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (cfg.hairStyle === "side_fishtail") {
      // Romantic side fishtail braid draped gracefully over one shoulder
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        ctx.ellipse(-18 - k * 2.5 + hairSway * 0.35, 10 + k * 19, 11.5 - k * 0.8, 12, 0.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = cfg.accentColor || "#fde68a";
      ctx.beginPath(); ctx.arc(-32 + hairSway * 0.4, 122, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hGrad;
    } else if (cfg.hairStyle === "sleek_low_ponytail") {
      // Elegant low executive ponytail tied with gold clasp
      ctx.beginPath();
      ctx.moveTo(-24, 2);
      ctx.bezierCurveTo(-44, 26, -40 + hairSway * 0.8, 76, -24 + hairSway, 116);
      ctx.quadraticCurveTo(-8 + hairSway * 0.5, 90, -10, 14);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      rr(ctx, -26, 4, 14, 7, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hGrad;
    } else if (cfg.hairStyle === "wavy_bob_pearl") {
      // Soft shoulder-length wavy bob with pearl hairpin accent
      ctx.beginPath();
      ctx.moveTo(-28, -14);
      ctx.bezierCurveTo(-42, 16, -34 + hairSway * 0.3, 44, -22 + hairSway * 0.3, 52);
      ctx.quadraticCurveTo(0, 58, 22, 46);
      ctx.bezierCurveTo(30, 24, 24, 2, 18, -14);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath(); ctx.arc(-20, -18, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-13, -15, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hGrad;
    } else if (cfg.hairStyle === "bob") {
      ctx.beginPath();
      ctx.moveTo(-27, -14);
      ctx.quadraticCurveTo(-38, 24, -24 + hairSway * 0.3, 44);
      ctx.quadraticCurveTo(0, 48, 18, 36);
      ctx.quadraticCurveTo(24, 12, 18, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Back leg
  if (pose !== "closeup") {
    drawSlenderLeg(ctx, -6, hipY, -9 + legB, -4, female ? cfg.skinColor : cfg.bottomColor, cfg.shoeColor, female, ink);
  }

  // 3. Back arm
  ctx.save();
  ctx.translate(female ? 2 : 5, shoulderY + 10);
  ctx.rotate(bodyLean);
  const backArmA = pose === "fallen" ? 0.72 : 0.16 - armSwing * 0.02;
  drawSlenderArm(ctx, 0, 0, backArmA, cfg.topColor, cfg.skinColor, female ? 52 : 58, female, ink);
  ctx.restore();

  // 4. Front leg
  if (pose !== "closeup") {
    drawSlenderLeg(ctx, 7, hipY, 9 + legA, -4, female ? cfg.skinColor : cfg.bottomColor, cfg.shoeColor, female, ink);
  }

  // 5. Elegant Torso / Outfit
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(bodyLean);
  lineStyle(ctx, 2.5, ink);

  const tH = 78 * heightScale;
  if (cfg.outfitStyle === "hanfu_female" || cfg.outfitStyle === "medieval_gown") {
    // Flowing Ancient Hanfu / Medieval Noble Gown with cross-collar & silk waist ribbon
    const gGrad = ctx.createLinearGradient(-44, -tH, 44, 96);
    gGrad.addColorStop(0, topLight);
    gGrad.addColorStop(0.5, cfg.topColor);
    gGrad.addColorStop(1, topDark);
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -tH + 4);
    ctx.lineTo(18, -tH + 4);
    ctx.bezierCurveTo(32, -10, 48 + hairSway * 0.3, 62, 50 + hairSway * 0.35, 92);
    ctx.quadraticCurveTo(0, 102, -50 + hairSway * 0.25, 92);
    ctx.bezierCurveTo(-46, 58, -30, -10, -18, -tH + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crossed V silk lapel (Hanfu Y-collar) + floating waist sash ribbons
    ctx.strokeStyle = cfg.accentColor || "#fde68a";
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(-11, -tH + 4); ctx.lineTo(10, -tH + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -tH + 4); ctx.lineTo(-4, -tH + 24); ctx.stroke();
    ctx.fillStyle = cfg.accentColor || "#fde68a";
    lineStyle(ctx, 2.0, ink);
    rr(ctx, -19, -36, 38, 10, 4); ctx.fill(); ctx.stroke();
    // Flowing silk ribbon tails
    ctx.fillStyle = cfg.accentColor || "#fde68a";
    ctx.beginPath();
    ctx.moveTo(-4, -26); ctx.quadraticCurveTo(-12 + hairSway * 0.4, 24, -8 + hairSway * 0.6, 68);
    ctx.lineTo(3 + hairSway * 0.6, 68); ctx.quadraticCurveTo(0 + hairSway * 0.3, 24, 6, -26);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (cfg.outfitStyle === "hanfu_male") {
    // Imperial / Noble Ancient Male Robe with gold trim & jade belt
    const rGrad = ctx.createLinearGradient(-32, -tH, 32, 86);
    rGrad.addColorStop(0, topLight);
    rGrad.addColorStop(0.5, cfg.topColor);
    rGrad.addColorStop(1, topDark);
    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.moveTo(-25, -tH + 4);
    ctx.lineTo(25, -tH + 4);
    ctx.lineTo(36, 84);
    ctx.quadraticCurveTo(0, 92, -36, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold Y-collar trim & imperial waist belt with jade pendant
    ctx.strokeStyle = cfg.accentColor || "#fbbf24";
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-14, -tH + 4); ctx.lineTo(14, -tH + 38); ctx.stroke();
    ctx.fillStyle = cfg.accentColor || "#fbbf24";
    lineStyle(ctx, 2.2, ink);
    rr(ctx, -24, -30, 48, 12, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#34d399";
    ctx.beginPath(); ctx.arc(0, -24, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cfg.outfitStyle === "cardigan_dress" || cfg.outfitStyle === "school_uniform") {
    // Cozy pastel cardigan over pleated dress / classic school uniform with ribbon bow
    ctx.fillStyle = cfg.bottomColor || "#1e3a8a";
    ctx.beginPath();
    ctx.moveTo(-17, -22); ctx.lineTo(17, -22); ctx.lineTo(35, 50); ctx.quadraticCurveTo(0, 58, -35, 50); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Knit cardigan / blazer bodice
    ctx.fillStyle = cfg.topColor;
    rr(ctx, -20, -tH + 2, 40, tH - 18, 10); ctx.fill(); ctx.stroke();
    // Crisp white inner blouse V + cute neck bow
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-9, -tH + 2); ctx.lineTo(11, -tH + 2); ctx.lineTo(1, -tH + 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = cfg.accentColor || "#e11d48";
    ctx.beginPath(); ctx.ellipse(-5, -tH + 24, 7, 4.5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(7, -tH + 24, 7, 4.5, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (cfg.outfitStyle === "knight_cloak" || cfg.outfitStyle === "sweater_coat") {
    // Regal European Noble Cloak / Cozy Winter Trench Coat + Turtleneck
    const cGrad = ctx.createLinearGradient(-28, -tH, 28, 72);
    cGrad.addColorStop(0, topLight); cGrad.addColorStop(1, topDark);
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(-26, -tH + 4); ctx.lineTo(26, -tH + 4); ctx.lineTo(34, 68); ctx.quadraticCurveTo(0, 76, -34, 68); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // High cozy turtleneck / noble gold cravat
    ctx.fillStyle = cfg.outfitStyle === "knight_cloak" ? (cfg.accentColor || "#fbbf24") : "#f8fafc";
    rr(ctx, -10, -tH - 2, 20, 18, 5); ctx.fill(); ctx.stroke();
    if (cfg.outfitStyle === "knight_cloak") {
      // Golden shoulder epaulettes & chest clasp
      ctx.fillStyle = "#fbbf24";
      rr(ctx, -28, -tH + 1, 14, 7, 3); ctx.fill(); ctx.stroke();
      rr(ctx, 14, -tH + 1, 14, 7, 3); ctx.fill(); ctx.stroke();
    }
  } else if (cfg.outfitStyle === "trench_executive" || cfg.outfitStyle === "doctor_coat") {
    // Crisp belted executive trench coat OR white medical doctor coat with lapel & ID badge
    const isDoc = cfg.outfitStyle === "doctor_coat";
    const cGrad = ctx.createLinearGradient(-26, -tH, 26, 76);
    cGrad.addColorStop(0, isDoc ? "#ffffff" : topLight);
    cGrad.addColorStop(1, isDoc ? "#e2e8f0" : topDark);
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -tH + 4); ctx.lineTo(22, -tH + 4); ctx.lineTo(31, 74); ctx.quadraticCurveTo(0, 82, -31, 74); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Inner silk blouse / scrubs V
    ctx.fillStyle = cfg.accentColor || (isDoc ? "#34d399" : "#fff1f2");
    ctx.beginPath(); ctx.moveTo(-9, -tH + 4); ctx.lineTo(10, -tH + 4); ctx.lineTo(1, -tH + 44); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!isDoc) {
      // Belted waist buckle for executive trench coat
      ctx.fillStyle = shadeHex(cfg.topColor, -28);
      rr(ctx, -23, -26, 46, 9, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      rr(ctx, -5, -27, 10, 11, 2); ctx.fill(); ctx.stroke();
    } else {
      // Doctor ID badge on chest pocket
      ctx.fillStyle = "#0284c7";
      rr(ctx, 8, -tH + 22, 10, 13, 2); ctx.fill(); ctx.stroke();
    }
  } else if (cfg.outfitStyle === "ao_dai_modern" || cfg.outfitStyle === "evening_velvet") {
    // Vietnamese modern Ao Dai with flowing front/back panels OR off-shoulder velvet gala gown
    const isAoDai = cfg.outfitStyle === "ao_dai_modern";
    if (isAoDai) {
      // Wide flowing silk trousers underneath
      ctx.fillStyle = cfg.bottomColor || "#fffbeb";
      ctx.fillRect(-16, 20, 14, 72); ctx.strokeRect(-16, 20, 14, 72);
      ctx.fillRect(2, 20, 14, 72); ctx.strokeRect(2, 20, 14, 72);
    }
    const gGrad = ctx.createLinearGradient(-36, -tH, 36, 88);
    gGrad.addColorStop(0, topLight); gGrad.addColorStop(0.55, cfg.topColor); gGrad.addColorStop(1, topDark);
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -tH + 6); ctx.lineTo(18, -tH + 6);
    ctx.bezierCurveTo(24, -12, (isAoDai ? 28 : 46) + hairSway * 0.3, 60, (isAoDai ? 26 : 48) + hairSway * 0.35, 86);
    ctx.quadraticCurveTo(0, 94, -(isAoDai ? 26 : 48) + hairSway * 0.25, 86);
    ctx.bezierCurveTo(-(isAoDai ? 28 : 46), 60, -24, -12, -18, -tH + 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (isAoDai) {
      // Mandarin silk collar + floral embroidered sash
      ctx.fillStyle = cfg.accentColor || "#fde68a";
      rr(ctx, -10, -tH - 1, 20, 8, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cfg.accentColor || "#fde68a";
      ctx.beginPath(); ctx.arc(6, -tH + 34, 6, 0, Math.PI * 2); ctx.fill();
    } else {
      // Starlight shimmer belt on velvet evening gown
      ctx.fillStyle = cfg.accentColor || "#e2e8f0";
      rr(ctx, -18, -28, 36, 7, 3); ctx.fill(); ctx.stroke();
    }
  } else if (cfg.outfitStyle === "evening_dress" || cfg.outfitStyle === "skirt_top") {
    const isGown = cfg.outfitStyle === "evening_dress";
    // Flowing layered dress / skirt with gradient sheen
    const dressGrad = ctx.createLinearGradient(-34, -22, 36, isGown ? 82 : 42);
    dressGrad.addColorStop(0, isGown ? topLight : cfg.bottomColor);
    dressGrad.addColorStop(0.55, isGown ? cfg.topColor : cfg.bottomColor);
    dressGrad.addColorStop(1, isGown ? topDark : shadeHex(cfg.bottomColor, -22));
    ctx.fillStyle = dressGrad;

    const hemY = isGown ? 84 : 44;
    const hemW = isGown ? 44 : 33;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(16, -24);
    ctx.bezierCurveTo(28, 6, hemW + hairSway * 0.25, hemY - 12, hemW + hairSway * 0.3, hemY);
    ctx.quadraticCurveTo(0, hemY + 9, -hemW + hairSway * 0.2, hemY);
    ctx.bezierCurveTo(-hemW, hemY - 14, -26, 6, -16, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft pleat fold lines on skirt
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -18); ctx.quadraticCurveTo(-14, 24, -18, hemY - 4);
    ctx.moveTo(7, -18); ctx.quadraticCurveTo(16, 24, 20, hemY - 4);
    ctx.stroke();

    // Fitted bodice / top
    lineStyle(ctx, 2.5, ink);
    const bodGrad = ctx.createLinearGradient(-20, -tH, 20, -18);
    bodGrad.addColorStop(0, topLight);
    bodGrad.addColorStop(1, cfg.topColor);
    ctx.fillStyle = bodGrad;
    ctx.beginPath();
    ctx.moveTo(-17, -tH + 4);
    ctx.quadraticCurveTo(0, -tH - 2, 18, -tH + 4);
    ctx.quadraticCurveTo(21, -tH + 28, 16, -22);
    ctx.lineTo(-16, -22);
    ctx.quadraticCurveTo(-20, -tH + 28, -17, -tH + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate neckline / collarbone skin peek
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath();
    ctx.moveTo(-9, -tH + 2);
    ctx.quadraticCurveTo(2, -tH + 17, 11, -tH + 2);
    ctx.closePath();
    ctx.fill();
    lineStyle(ctx, 1.8, ink);
    ctx.stroke();

    // Waist ribbon sash
    ctx.fillStyle = cfg.accentColor || "#f472b6";
    rr(ctx, -17, -28, 34, 8, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    // Tailored CEO Suit or Stylish Romance Trench Coat
    const coatExtra = cfg.outfitStyle === "suit" ? 18 : 26;
    const wTop = female ? 20 : 25;
    const wWaist = female ? 17 : 22;
    const suitGrad = ctx.createLinearGradient(-wTop, -tH, wTop, coatExtra);
    suitGrad.addColorStop(0, topLight);
    suitGrad.addColorStop(0.5, cfg.topColor);
    suitGrad.addColorStop(1, topDark);
    ctx.fillStyle = suitGrad;

    ctx.beginPath();
    ctx.moveTo(-wTop, -tH + 4);
    ctx.quadraticCurveTo(0, -tH - 3, wTop, -tH + 4);
    ctx.lineTo(wWaist + 3, coatExtra);
    ctx.quadraticCurveTo(0, coatExtra + 6, -wWaist - 3, coatExtra);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp shirt V + lapels + silk tie
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-8, -tH + 2);
    ctx.lineTo(13, -tH + 2);
    ctx.lineTo(4, -tH + 42);
    ctx.closePath();
    ctx.fill();
    lineStyle(ctx, 2, ink);
    ctx.stroke();

    // Suit lapels
    ctx.fillStyle = topDark;
    ctx.beginPath();
    ctx.moveTo(-9, -tH + 2); ctx.lineTo(-15, -tH + 22); ctx.lineTo(3, -tH + 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(13, -tH + 2); ctx.lineTo(18, -tH + 20); ctx.lineTo(4, -tH + 42); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Silk necktie
    if (cfg.outfitStyle === "suit") {
      ctx.fillStyle = cfg.accentColor || "#be123c";
      ctx.beginPath();
      ctx.moveTo(1, -tH + 7);
      ctx.lineTo(6, -tH + 7);
      ctx.lineTo(7, -tH + 35);
      ctx.lineTo(3.5, -tH + 43);
      ctx.lineTo(0, -tH + 35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Pocket square detail
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(10, -tH + 34); ctx.lineTo(18, -tH + 31); ctx.lineTo(18, -tH + 37); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // 6. Slender Neck & Manhua Head
  ctx.save();
  ctx.translate(bodyLean * 22, headY);
  ctx.rotate(bodyLean * 0.25);

  // Neck + soft under-chin shadow
  lineStyle(ctx, 2.2, ink);
  ctx.fillStyle = cfg.skinColor;
  rr(ctx, -6.5, 22, 13, 20, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.ellipse(1, 26, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate Manhua / Anime Face Contour (tapered chin facing slightly right +3/4 view)
  const faceGrad = ctx.createRadialGradient(4, -4, 4, 0, 4, 34);
  faceGrad.addColorStop(0, cfg.skinColor);
  faceGrad.addColorStop(0.82, cfg.skinColor);
  faceGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = faceGrad;
  lineStyle(ctx, 2.4, ink);
  ctx.beginPath();
  ctx.moveTo(-24, -8);
  ctx.bezierCurveTo(-26, -34, 24, -36, 25, -8);
  ctx.bezierCurveTo(26, 10, 18, 24, 6, 28);
  ctx.quadraticCurveTo(-4, 29, -15, 20);
  ctx.bezierCurveTo(-23, 12, -24, 2, -24, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate Ear
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath();
  ctx.ellipse(-22, 3, 4.8, 7.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive Manhua Face (Eyes, Lashes, Blush, Nose, Lips)
  drawRomanceFace(ctx, { female, expression, speaking, eyeHex, t, ink });

  // Front Hair Crown, Bangs & Glossy Silk Highlight
  drawRomanceFrontHair(ctx, { cfg, female, hairDark, hairLight, hairSway, ink });

  ctx.restore();

  // 7. Front Arm + Romantic Prop
  ctx.save();
  ctx.translate(female ? -3 : -5, shoulderY + 10);
  ctx.rotate(bodyLean);
  let frontAngle = -0.14 + armSwing * 0.022;
  if (prop === "umbrella") frontAngle = -0.58;
  else if (prop === "bouquet" || prop === "ring_box" || prop === "letter" || prop === "coffee_cup") frontAngle = -0.78;
  else if (pose === "point") frontAngle = -1.15;

  const hand = drawSlenderArm(ctx, 0, 0, frontAngle, cfg.topColor, cfg.skinColor, female ? 52 : 58, female, ink);
  if (prop && prop !== "none") {
    drawRomanceProp(ctx, prop, hand.x, hand.y, t, customPropImg, ink);
  }
  ctx.restore();

  ctx.restore();
}

function drawSlenderLeg(ctx, x0, y0, x1, y1, color, shoeColor, female, ink) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = female ? 13.5 : 16.5;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.lineWidth = female ? 8.8 : 11.5;
  ctx.strokeStyle = color;
  ctx.stroke();

  // Delicate heel / dress shoe
  lineStyle(ctx, 2.2, ink);
  ctx.fillStyle = shoeColor || (female ? "#881337" : "#18181b");
  ctx.beginPath();
  ctx.ellipse(x1 + 5, y1 + 1, female ? 12 : 14.5, female ? 5.2 : 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSlenderArm(ctx, x0, y0, angle, sleeveColor, skinColor, len, female, ink) {
  const x1 = x0 + Math.sin(angle) * -len;
  const y1 = y0 + Math.cos(angle) * len;
  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = female ? 12.5 : 15;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.lineWidth = female ? 7.8 : 10;
  ctx.strokeStyle = sleeveColor;
  ctx.stroke();

  // Slender hand
  lineStyle(ctx, 2, ink);
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(x1, y1, female ? 5.8 : 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return { x: x1, y: y1 };
}

function drawRomanceFace(ctx, { female, expression, speaking, eyeHex, t, ink }) {
  const blinkPhase = t % 4.3;
  const blinking = blinkPhase > 4.16;

  // Soft airbrushed cheek blush (stronger on blush/gentle_smile/crying)
  const blushAlpha = expression === "blush" ? 0.52 : expression === "gentle_smile" ? 0.34 : expression === "crying" ? 0.36 : 0.2;
  [[-1, 8], [18, 8]].forEach(([bx, by]) => {
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, 9.5);
    bg.addColorStop(0, `rgba(244, 114, 152, ${blushAlpha})`);
    bg.addColorStop(1, "rgba(244, 114, 152, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, 9.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Expressive Almond Manhua Eyes (left eye at x=2, right eye at x=17)
  const eyes = [
    { cx: 2.5, cy: -1.5, rx: female ? 5.8 : 5.2, ry: female ? 6.6 : 5.0 },
    { cx: 16.5, cy: -1.5, rx: female ? 5.1 : 4.6, ry: female ? 6.3 : 4.8 },
  ];

  eyes.forEach((e, idx) => {
    if (blinking) {
      lineStyle(ctx, 2.3, ink);
      ctx.beginPath();
      ctx.moveTo(e.cx - e.rx, e.cy + 1);
      ctx.quadraticCurveTo(e.cx, e.cy + 4, e.cx + e.rx, e.cy + 1);
      ctx.stroke();
      return;
    }

    // Sclera (warm ivory white)
    ctx.fillStyle = "#fffdfd";
    ctx.beginPath();
    ctx.ellipse(e.cx, e.cy, e.rx, e.ry * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    // Multi-tone glossy iris
    const irisGrad = ctx.createLinearGradient(e.cx, e.cy - e.ry, e.cx, e.cy + e.ry);
    irisGrad.addColorStop(0, shadeHex(eyeHex, -28));
    irisGrad.addColorStop(0.55, eyeHex);
    irisGrad.addColorStop(1, shadeHex(eyeHex, 55));
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(e.cx + 0.8, e.cy + 0.5, e.rx * 0.72, e.ry * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = "#140b18";
    ctx.beginPath();
    ctx.ellipse(e.cx + 0.9, e.cy + 0.5, e.rx * 0.34, e.ry * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin specular star catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(e.cx - 1.1, e.cy - 2.1, female ? 2.1 : 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.cx + 2.2, e.cy + 2.0, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Thick graceful upper lash arch + flick for female
    lineStyle(ctx, female ? 2.8 : 2.5, ink);
    ctx.beginPath();
    ctx.moveTo(e.cx - e.rx - (female && idx === 0 ? 2 : 0), e.cy - 1);
    ctx.quadraticCurveTo(e.cx, e.cy - e.ry - 2.2, e.cx + e.rx + (female && idx === 1 ? 1.5 : 0), e.cy - 1.5);
    ctx.stroke();

    // Subtle delicate lower lash line
    lineStyle(ctx, 1.2, "rgba(42,24,38,0.55)");
    ctx.beginPath();
    ctx.moveTo(e.cx - e.rx * 0.65, e.cy + e.ry * 0.75);
    ctx.quadraticCurveTo(e.cx, e.cy + e.ry * 0.95, e.cx + e.rx * 0.65, e.cy + e.ry * 0.75);
    ctx.stroke();
  });

  // Eyebrows (delicate & expressive)
  lineStyle(ctx, female ? 1.8 : 2.5, ink);
  const sad = expression === "crying" || expression === "heartbroken" || expression === "worried" || expression === "scared";
  const mad = expression === "angry" || expression === "determined";
  if (sad) {
    ctx.beginPath(); ctx.moveTo(-3, -10.5); ctx.quadraticCurveTo(2.5, -13.5, 7.5, -13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -13); ctx.quadraticCurveTo(16.5, -13.5, 21.5, -10.5); ctx.stroke();
  } else if (mad) {
    ctx.beginPath(); ctx.moveTo(-3, -13.5); ctx.lineTo(7.5, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(21.5, -13.5); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-3, -11.5); ctx.quadraticCurveTo(2.5, -14, 7.5, -11.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -11.8); ctx.quadraticCurveTo(16.5, -14, 21.5, -11.5); ctx.stroke();
  }

  // Glistening tears when crying or heartbroken
  if (expression === "crying" || expression === "heartbroken") {
    const drop = (t * 20) % 14;
    ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
    ctx.beginPath(); ctx.ellipse(1.5, 5.5 + drop * 0.5, 2.2, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16.8, 6.2 + ((drop + 6) % 14) * 0.5, 1.9, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Minimalist Anime Nose hint
  lineStyle(ctx, 1.5, "rgba(120, 68, 72, 0.55)");
  ctx.beginPath();
  ctx.moveTo(11.5, 3);
  ctx.lineTo(13.2, 7);
  ctx.lineTo(11.2, 7.8);
  ctx.stroke();

  // Expressive Lips
  const mx = 10.5;
  const my = 15.5;
  if (speaking) {
    const open = 2.6 + Math.abs(Math.sin(t * 15)) * 3.8;
    ctx.fillStyle = female ? "#e17088" : "#a85768";
    lineStyle(ctx, 1.8, ink);
    ctx.beginPath();
    ctx.ellipse(mx, my, 4.6, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (sad) {
    lineStyle(ctx, 2.0, female ? "#be4b69" : ink);
    ctx.beginPath();
    ctx.moveTo(mx - 4.8, my + 2.5);
    ctx.quadraticCurveTo(mx, my - 1.5, mx + 4.8, my + 2.5);
    ctx.stroke();
  } else if (expression === "gentle_smile" || expression === "blush") {
    lineStyle(ctx, 2.0, female ? "#be4b69" : ink);
    ctx.beginPath();
    ctx.moveTo(mx - 5.2, my - 0.5);
    ctx.quadraticCurveTo(mx, my + 4.2, mx + 5.6, my - 0.8);
    ctx.stroke();
    if (female) {
      ctx.fillStyle = "rgba(244, 114, 152, 0.45)";
      ctx.beginPath(); ctx.ellipse(mx, my + 1.8, 3.8, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (expression === "shocked") {
    ctx.fillStyle = "#9f3a54";
    lineStyle(ctx, 1.8, ink);
    ctx.beginPath(); ctx.ellipse(mx, my + 0.5, 3.6, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    lineStyle(ctx, 1.9, female ? "#be4b69" : ink);
    ctx.beginPath();
    ctx.moveTo(mx - 4.5, my + 0.4);
    ctx.quadraticCurveTo(mx + 0.5, my + 2.2, mx + 5.0, my + 0.2);
    ctx.stroke();
  }
}

function drawRomanceFrontHair(ctx, { cfg, female, hairDark, hairLight, hairSway, ink }) {
  const grad = ctx.createLinearGradient(-28, -42, 24, 16);
  grad.addColorStop(0, hairLight);
  grad.addColorStop(0.42, cfg.hairColor);
  grad.addColorStop(1, hairDark);

  ctx.fillStyle = grad;
  lineStyle(ctx, 2.2, ink);

  if (female) {
    // Silky crown + wispy romantic bangs + cheek-framing side locks
    ctx.beginPath();
    ctx.moveTo(-27, 4);
    ctx.bezierCurveTo(-32, -26, -16, -42, 4, -40);
    ctx.bezierCurveTo(22, -39, 30, -24, 27, -4);
    // Wispy bangs across forehead
    ctx.lineTo(22, -13);
    ctx.lineTo(18, -3);
    ctx.lineTo(12, -15);
    ctx.lineTo(5, -4);
    ctx.lineTo(-2, -15);
    ctx.lineTo(-9, -4);
    ctx.lineTo(-16, -13);
    // Left cheek framing lock
    ctx.bezierCurveTo(-22, 12, -20 + hairSway * 0.4, 34, -14 + hairSway * 0.5, 48);
    ctx.quadraticCurveTo(-28, 32, -27, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right delicate framing strand
    ctx.beginPath();
    ctx.moveTo(23, -12);
    ctx.bezierCurveTo(29, 8, 28 + hairSway * 0.3, 28, 22 + hairSway * 0.4, 42);
    ctx.quadraticCurveTo(21, 18, 20, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Handsome Manhua Male CEO parted swept hair
    ctx.beginPath();
    ctx.moveTo(-25, 6);
    ctx.bezierCurveTo(-30, -22, -18, -42, 4, -41);
    ctx.bezierCurveTo(22, -40, 31, -24, 28, -5);
    // Swept side-part bangs
    ctx.lineTo(23, -16);
    ctx.lineTo(17, -6);
    ctx.lineTo(11, -17);
    ctx.lineTo(3, -5);
    ctx.lineTo(-4, -17);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-19, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Glossy Manhua Hair Shine Halo Arc
  ctx.strokeStyle = "rgba(255, 255, 255, 0.30)";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -22, 18, Math.PI * 1.15, Math.PI * 1.78);
  ctx.stroke();

  // Ancient / Intellectual Accessories (Floral Hairpin | Royal Jade Crown | Slim Gold Glasses)
  if (cfg.hairStyle === "glasses_parted") {
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(2.5, -1.5, 7.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(16.5, -1.5, 6.8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9.5, -1.5); ctx.lineTo(10.0, -1.5); ctx.stroke();
  }
  if (cfg.hairStyle === "ancient_bun") {
    lineStyle(ctx, 2.0, ink);
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath(); ctx.arc(-6, -42, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Golden hairpin + pink blossom
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, -48); ctx.lineTo(18, -36); ctx.stroke();
    ctx.fillStyle = "#f472b6";
    ctx.beginPath(); ctx.arc(-8, -44, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(-8, -44, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (cfg.hairStyle === "ancient_crown") {
    lineStyle(ctx, 2.0, ink);
    ctx.fillStyle = "#fbbf24";
    rr(ctx, -10, -52, 20, 15, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(0, -45, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRomanceProp(ctx, prop, x, y, t, customPropImg, ink) {
  ctx.save();
  ctx.translate(x, y);
  lineStyle(ctx, 2.4, ink);

  if (customPropImg) {
    ctx.drawImage(customPropImg, -26, -34, 60, 60);
    ctx.restore();
    return;
  }

  if (prop === "umbrella") {
    // Sleek clear vinyl romance umbrella held cleanly above head
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -142); ctx.stroke();
    // J-handle
    ctx.strokeStyle = "#f8fafc";
    ctx.beginPath(); ctx.arc(-5, 10, 5, 0, Math.PI); ctx.stroke();
    // Translucent canopy
    const uGrad = ctx.createLinearGradient(0, -210, 0, -132);
    uGrad.addColorStop(0, "rgba(224, 242, 254, 0.65)");
    uGrad.addColorStop(1, "rgba(186, 230, 253, 0.28)");
    ctx.fillStyle = uGrad;
    lineStyle(ctx, 2.5, "rgba(226,232,240,0.85)");
    ctx.beginPath();
    ctx.arc(0, -134, 72, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Umbrella ribs
    ctx.lineWidth = 1.4;
    [-36, 0, 36].forEach((rx) => {
      ctx.beginPath(); ctx.moveTo(0, -206); ctx.quadraticCurveTo(rx * 0.7, -170, rx, -134); ctx.stroke();
    });
  } else if (prop === "bouquet") {
    // Wrapped pastel-paper rose bouquet
    ctx.fillStyle = "#fce7f3";
    ctx.beginPath(); ctx.moveTo(-4, 16); ctx.lineTo(-22, -22); ctx.lineTo(22, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    [[-11, -24, "#e11d48"], [0, -32, "#f43f5e"], [11, -24, "#be123c"], [-5, -18, "#fb7185"], [6, -18, "#f43f5e"]].forEach(([rx, ry, c]) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(rx, ry, 8.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    // Satin bow
    ctx.fillStyle = "#fbbf24";
    rr(ctx, -8, -4, 16, 6, 3); ctx.fill(); ctx.stroke();
  } else if (prop === "ring_box") {
    ctx.fillStyle = "#881337";
    rr(ctx, -14, -14, 28, 22, 5); ctx.fill(); ctx.stroke();
    // Sparkling diamond ring glow
    const gl = ctx.createRadialGradient(0, -6, 1, 0, -6, 18);
    gl.addColorStop(0, "rgba(254, 240, 138, 0.9)");
    gl.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(0, -6, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(0, -5, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === "letter") {
    ctx.fillStyle = "#fffbeb";
    rr(ctx, -17, -12, 34, 23, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-17, -12); ctx.lineTo(0, 2); ctx.lineTo(17, -12); ctx.stroke();
    // Wax heart seal
    ctx.fillStyle = "#e11d48";
    ctx.beginPath(); ctx.arc(0, 2, 4, 0, Math.PI * 2); ctx.fill();
  } else if (prop === "fan") {
    // Silk round ancient peach-blossom fan (quạt tròn cổ trang)
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -14); ctx.stroke();
    ctx.fillStyle = "#fff1f2"; lineStyle(ctx, 2.4, "#b45309");
    ctx.beginPath(); ctx.arc(0, -34, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f472b6";
    [[-7, -38], [5, -32], [-2, -26]].forEach(([fx, fy]) => {
      ctx.beginPath(); ctx.arc(fx, fy, 4.5, 0, Math.PI * 2); ctx.fill();
    });
  } else if (prop === "lantern") {
    // Glowing ancient red paper lantern on wooden pole
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(22, -32); ctx.lineTo(22, -16); ctx.stroke();
    const lg = ctx.createRadialGradient(22, 0, 4, 22, 0, 36);
    lg.addColorStop(0, "rgba(253, 224, 71, 0.65)"); lg.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(22, 0, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#dc2626"; lineStyle(ctx, 2.0, ink);
    ctx.beginPath(); ctx.ellipse(22, 0, 14, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === "sword") {
    ctx.rotate(-0.4);
    ctx.fillStyle = "#e2e8f0"; lineStyle(ctx, 2.2, ink);
    ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(-4, -84); ctx.lineTo(0, -96); ctx.lineTo(4, -84); ctx.lineTo(3, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fbbf24"; rr(ctx, -12, -8, 24, 6, 2); ctx.fill(); ctx.stroke();
  } else if (prop === "scroll") {
    ctx.fillStyle = "#fef3c7"; lineStyle(ctx, 2.2, "#92400e");
    rr(ctx, -18, -10, 36, 18, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-20, -12, 5, 22); ctx.fillRect(15, -12, 5, 22);
  } else if (prop === "violin") {
    ctx.rotate(-0.35);
    ctx.fillStyle = "#9a3412"; lineStyle(ctx, 2.2, ink);
    ctx.beginPath(); ctx.ellipse(0, -10, 15, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#431407"; rr(ctx, -3, -52, 6, 26, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(26, -16); ctx.stroke();
  } else if (prop === "book") {
    ctx.fillStyle = "#fef3c7"; lineStyle(ctx, 2.2, "#78350f");
    rr(ctx, -18, -14, 18, 24, 2); ctx.fill(); ctx.stroke();
    rr(ctx, 0, -14, 18, 24, 2); ctx.fill(); ctx.stroke();
  } else if (prop === "cat") {
    // Adorable plump orange tabby cat held in arms!
    ctx.fillStyle = "#fb923c"; lineStyle(ctx, 2.2, ink);
    ctx.beginPath(); ctx.ellipse(0, -4, 18, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(-15, -24); ctx.lineTo(-4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -14); ctx.lineTo(15, -24); ctx.lineTo(4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#18181b";
    ctx.beginPath(); ctx.arc(-5, -6, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (prop === "camera") {
    ctx.fillStyle = "#334155"; lineStyle(ctx, 2.2, ink);
    rr(ctx, -16, -12, 32, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(0, -1, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === "jade_flute") {
    ctx.rotate(-0.65);
    ctx.fillStyle = "#6ee7b7"; lineStyle(ctx, 2.0, "#065f46");
    rr(ctx, -4, -56, 8, 68, 4); ctx.fill(); ctx.stroke();
  } else if (prop === "briefcase") {
    ctx.fillStyle = "#451a03"; lineStyle(ctx, 2.2, ink);
    rr(ctx, -20, -10, 40, 26, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#451a03"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -10, 7, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#fbbf24"; ctx.fillRect(-5, -2, 10, 5);
  } else if (prop === "paintbrush") {
    // Artist wooden palette + slender brush
    ctx.fillStyle = "#d97706"; lineStyle(ctx, 2.0, ink);
    ctx.beginPath(); ctx.ellipse(-2, 0, 18, 13, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    [[-10, -4, "#f43f5e"], [0, -6, "#fde047"], [8, -2, "#38bdf8"], [3, 6, "#34d399"]].forEach(([px, py, pc]) => {
      ctx.fillStyle = pc; ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(18, -24); ctx.stroke();
  } else if (prop === "champagne") {
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -6); ctx.moveTo(-7, 12); ctx.lineTo(7, 12); ctx.stroke();
    ctx.fillStyle = "rgba(254, 240, 138, 0.85)"; lineStyle(ctx, 1.8, "#f8fafc");
    ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(6, -34); ctx.lineTo(4, -6); ctx.lineTo(-4, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (prop === "stethoscope") {
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -12, 14, 0, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 16); ctx.stroke();
    ctx.fillStyle = "#94a3b8"; lineStyle(ctx, 2.0, ink);
    ctx.beginPath(); ctx.arc(0, 18, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === "coffee_cup") {
    ctx.fillStyle = "#fff7ed";
    rr(ctx, -9, -14, 19, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-9, -6, 19, 7);
    // Gentle steam wisps
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.6;
    const sw = Math.sin(t * 3) * 3;
    ctx.beginPath(); ctx.moveTo(-2, -18); ctx.quadraticCurveTo(-2 + sw, -25, -1, -32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -18); ctx.quadraticCurveTo(4 - sw, -24, 5, -30); ctx.stroke();
  }
  ctx.restore();
}
