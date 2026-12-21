/**
 * survival-studio · engine/characters.js
 * Deterministic 2D Vector Puppet Rig & Zombie Renderer (1920x1080 coordinate space).
 * Clean flat cartoon style with thick rounded black outlines, swappable expressions,
 * lip-sync, customizable channel mascot presets, props, and blurred silhouette zombies.
 */

export const DEFAULT_MASCOT = {
  id: "hero",
  name: "Minh",
  role: "kỹ sư điện · trực ca đêm",
  badgeColor: "#0f766e",
  skinColor: "#f3cdb0",
  hairStyle: "spiky",
  hairColor: "#141820",
  outfitStyle: "tactical_hoodie",
  topColor: "#0d9488",
  accentColor: "#f59e0b",
  bottomColor: "#334155",
  shoeColor: "#1e293b",
  accessory: "backpack",
  prop: "flashlight",
  gender: "male",
};

export const PRESET_CAST = {
  doctor: {
    id: "doctor",
    name: "Bác sĩ Lan",
    role: "bác sĩ trực · khoa cấp cứu",
    badgeColor: "#be185d",
    skinColor: "#f6d5bc",
    hairStyle: "ponytail",
    hairColor: "#18181b",
    outfitStyle: "labcoat",
    topColor: "#e2e8f0",
    accentColor: "#38bdf8",
    bottomColor: "#334155",
    shoeColor: "#1e293b",
    accessory: "glasses",
    prop: "medkit",
    gender: "female",
  },
  guard: {
    id: "guard",
    name: "Chú Hải",
    role: "bảo vệ · ca trực cổng sau",
    badgeColor: "#b45309",
    skinColor: "#e7ba97",
    hairStyle: "elder_cap",
    hairColor: "#94a3b8",
    outfitStyle: "shirt",
    topColor: "#1d4ed8",
    accentColor: "#fbbf24",
    bottomColor: "#1e293b",
    shoeColor: "#0f172a",
    accessory: "cap",
    prop: "crowbar",
    gender: "male",
  },
  student_girl: {
    id: "student_girl",
    name: "Thảo",
    role: "sinh viên thực tập",
    badgeColor: "#db2777",
    skinColor: "#f8d8c0",
    hairStyle: "ponytail",
    hairColor: "#111827",
    outfitStyle: "skirt_top",
    topColor: "#f472b6",
    accentColor: "#ffffff",
    bottomColor: "#f8fafc",
    shoeColor: "#334155",
    accessory: "headband",
    prop: "none",
    gender: "female",
  },
};

function outlineStyle(ctx, lw = 4.2) {
  ctx.strokeStyle = "#0b0d12";
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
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
 * Draw a customizable 2D survival character.
 * Origin (x, y) is the character's feet center on the ground line.
 */
export function drawCharacter(ctx, spec, state = {}) {
  const cfg = { ...DEFAULT_MASCOT, ...(spec || {}) };
  const {
    x = 960,
    y = 760,
    scale = 1.0,
    facing = 1, // 1 = right, -1 = left
    pose = "idle", // idle | walk | sneak | run | shush | crouch | point | closeup
    expression = "calm", // calm | worried | scared | determined | shocked | tired | angry
    speaking = false,
    prop = cfg.prop || "none",
    customPropImg = null,
    t = 0,
    flashlightOn = false,
  } = state;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  // Procedural pose kinematics (pure function of t)
  let walkSpeed = 0;
  let strideAmp = 0;
  let bodyLean = 0;
  let crouchDrop = 0;
  let bob = Math.sin(t * 2.4) * 2.2;

  if (pose === "walk") {
    walkSpeed = 6.2;
    strideAmp = 24;
    bodyLean = 0.05;
    bob = Math.abs(Math.sin(t * walkSpeed)) * -7;
  } else if (pose === "sneak") {
    walkSpeed = 3.2;
    strideAmp = 18;
    bodyLean = 0.2;
    crouchDrop = 16;
    bob = Math.abs(Math.sin(t * walkSpeed)) * -4;
  } else if (pose === "run") {
    walkSpeed = 11.5;
    strideAmp = 34;
    bodyLean = 0.24;
    crouchDrop = 8;
    bob = Math.abs(Math.sin(t * walkSpeed)) * -12;
  } else if (pose === "crouch") {
    crouchDrop = 54;
    bodyLean = 0.22;
    bob = Math.sin(t * 2.1) * 1.5;
  } else if (pose === "fallen") {
    // Character knocked onto the ground, sitting/leaning back in shock
    crouchDrop = 74;
    bodyLean = -0.36;
    bob = Math.sin(t * 6.0) * 1.2;
  } else if (pose === "shush") {
    bodyLean = 0.04;
    bob = Math.sin(t * 2.0) * 1.5;
  } else if (pose === "point") {
    bodyLean = 0.08;
    bob = Math.sin(t * 2.5) * 1.8;
  }

  const phase = t * walkSpeed;
  const legA = Math.sin(phase) * strideAmp;
  const legB = Math.sin(phase + Math.PI) * strideAmp;
  const armSwing = Math.sin(phase + Math.PI) * (strideAmp * 0.7);

  // Ground shadow
  if (pose !== "closeup") {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const hipY = -88 + crouchDrop + bob;
  const shoulderY = hipY - 78;
  const headY = shoulderY - 38;

  // 1. Back accessory (backpack)
  if (cfg.accessory === "backpack") {
    ctx.save();
    ctx.translate(-22, shoulderY + 6);
    ctx.rotate(bodyLean * 0.6);
    outlineStyle(ctx, 4);
    ctx.fillStyle = "#3f3f46";
    drawRoundedRect(ctx, -20, 0, 28, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cfg.accentColor || "#f59e0b";
    drawRoundedRect(ctx, -17, 16, 22, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. Back leg & shoe
  if (pose !== "closeup") {
    if (pose === "fallen") {
      drawLeg(ctx, -4, hipY + 4, 48, -6, cfg.bottomColor, cfg.shoeColor, false);
    } else {
      drawLeg(ctx, -8, hipY, -10 + legB, -4, cfg.bottomColor, cfg.shoeColor, crouchDrop > 30);
    }
  }

  // 3. Back arm
  ctx.save();
  ctx.translate(4, shoulderY + 12);
  ctx.rotate(bodyLean);
  let backArmAngle = 0.25 - armSwing * 0.025;
  if (pose === "point" || (prop === "flashlight" && flashlightOn)) {
    backArmAngle = -1.2;
  } else if (pose === "fallen") {
    backArmAngle = 0.85;
  }
  drawArm(ctx, 0, 0, backArmAngle, cfg.topColor, cfg.skinColor, 54);
  ctx.restore();

  // 4. Front leg & shoe
  if (pose !== "closeup") {
    if (pose === "fallen") {
      drawLeg(ctx, 8, hipY + 6, 62, -4, cfg.bottomColor, cfg.shoeColor, false);
    } else {
      drawLeg(ctx, 8, hipY, 10 + legA, -4, cfg.bottomColor, cfg.shoeColor, crouchDrop > 30);
    }
  }

  // 5. Torso / Outfit
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(bodyLean);

  outlineStyle(ctx, 4.2);
  const torsoH = 82;

  if (cfg.outfitStyle === "skirt_top" || cfg.outfitStyle === "evening_dress") {
    // Skirt / flowing dress
    ctx.fillStyle = cfg.outfitStyle === "evening_dress" ? cfg.topColor : cfg.bottomColor;
    ctx.beginPath();
    ctx.moveTo(-22, -16);
    ctx.lineTo(22, -16);
    ctx.lineTo(cfg.outfitStyle === "evening_dress" ? 36 : 29, cfg.outfitStyle === "evening_dress" ? 58 : 32);
    ctx.lineTo(cfg.outfitStyle === "evening_dress" ? -36 : -29, cfg.outfitStyle === "evening_dress" ? 58 : 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top bodice
    ctx.fillStyle = cfg.topColor;
    drawRoundedRect(ctx, -23, -torsoH, 46, 68, 14);
    ctx.fill();
    ctx.stroke();

    // Collar / ribbon trim
    ctx.fillStyle = cfg.accentColor;
    ctx.beginPath();
    ctx.moveTo(-12, -torsoH);
    ctx.lineTo(12, -torsoH);
    ctx.lineTo(0, -torsoH + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Main torso jacket / hoodie / labcoat / shirt / CEO suit
    ctx.fillStyle = cfg.topColor;
    const bodyW = cfg.outfitStyle === "labcoat" ? 54 : 50;
    const coatExtra = cfg.outfitStyle === "labcoat" ? 28 : cfg.outfitStyle === "suit" ? 12 : 0;
    drawRoundedRect(ctx, -bodyW / 2, -torsoH, bodyW, torsoH + 8 + coatExtra, 14);
    ctx.fill();
    ctx.stroke();

    if (cfg.outfitStyle === "suit") {
      // Crisp white dress shirt V + silk tie
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(-10, -torsoH + 1);
      ctx.lineTo(14, -torsoH + 1);
      ctx.lineTo(3, -torsoH + 42);
      ctx.closePath();
      ctx.fill();
      outlineStyle(ctx, 2.8);
      ctx.stroke();
      ctx.fillStyle = cfg.accentColor || "#b91c1c";
      ctx.beginPath();
      ctx.moveTo(0, -torsoH + 6);
      ctx.lineTo(6, -torsoH + 6);
      ctx.lineTo(7, -torsoH + 38);
      ctx.lineTo(3, -torsoH + 46);
      ctx.lineTo(-1, -torsoH + 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (cfg.outfitStyle === "tactical_hoodie" || cfg.outfitStyle === "hoodie" || cfg.outfitStyle === "jacket") {
      // Hood folded behind neck
      ctx.fillStyle = cfg.topColor;
      ctx.beginPath();
      ctx.ellipse(-18, -torsoH + 6, 15, 11, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Zipper / tactical trim line
      ctx.strokeStyle = cfg.accentColor || "#f59e0b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(8, -torsoH + 4);
      ctx.lineTo(8, 2);
      ctx.stroke();

      if (cfg.outfitStyle === "tactical_hoodie") {
        // Chest pocket badge
        outlineStyle(ctx, 2.8);
        ctx.fillStyle = cfg.accentColor || "#f59e0b";
        drawRoundedRect(ctx, -14, -torsoH + 22, 16, 11, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Backpack strap across chest
      if (cfg.accessory === "backpack") {
        outlineStyle(ctx, 3);
        ctx.fillStyle = "#27272a";
        ctx.beginPath();
        ctx.moveTo(-14, -torsoH + 2);
        ctx.lineTo(-4, -torsoH + 2);
        ctx.lineTo(-9, 4);
        ctx.lineTo(-19, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (cfg.outfitStyle === "labcoat") {
      // Inner scrubs shirt
      ctx.fillStyle = cfg.accentColor || "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(-9, -torsoH + 2);
      ctx.lineTo(13, -torsoH + 2);
      ctx.lineTo(8, 8);
      ctx.lineTo(-5, 8);
      ctx.closePath();
      ctx.fill();
      outlineStyle(ctx, 3);
      ctx.stroke();
    } else if (cfg.outfitStyle === "apron") {
      ctx.fillStyle = "#f8fafc";
      drawRoundedRect(ctx, -16, -torsoH + 14, 34, torsoH + 12, 6);
      ctx.fill();
      ctx.stroke();
    } else if (cfg.outfitStyle === "shirt") {
      // Security / uniform pocket & badge
      ctx.fillStyle = cfg.accentColor || "#fbbf24";
      ctx.beginPath();
      ctx.arc(10, -torsoH + 24, 5, 0, Math.PI * 2);
      ctx.fill();
      outlineStyle(ctx, 2.5);
      ctx.stroke();
    }

    // Scarf accessory
    if (cfg.accessory === "scarf") {
      outlineStyle(ctx, 3.5);
      ctx.fillStyle = cfg.accentColor || "#ef4444";
      drawRoundedRect(ctx, -20, -torsoH - 5, 40, 15, 7);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, 8, -torsoH + 4, 12, 28, 5);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Head & Face
  ctx.save();
  const headOffsetX = Math.sin(bodyLean) * 76;
  ctx.translate(headOffsetX, headY);
  const headTilt = pose === "sneak" ? 0.08 : pose === "scared" ? -0.06 : Math.sin(t * 1.7) * 0.02;
  ctx.rotate(headTilt);

  // Hair behind head (ponytail / long_wavy)
  if (cfg.hairStyle === "long_wavy") {
    outlineStyle(ctx, 4.2);
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath();
    ctx.moveTo(-34, -8);
    ctx.quadraticCurveTo(-44, 34, -36, 78);
    ctx.quadraticCurveTo(-10, 88, 10, 74);
    ctx.quadraticCurveTo(18, 34, 14, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.hairStyle === "ponytail") {
    outlineStyle(ctx, 4);
    ctx.fillStyle = cfg.hairColor;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.quadraticCurveTo(-50, 2, -46, 30);
    ctx.quadraticCurveTo(-34, 24, -26, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair tie
    ctx.fillStyle = cfg.accentColor || "#ffffff";
    ctx.beginPath();
    ctx.arc(-28, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head circle
  outlineStyle(ctx, 4.4);
  ctx.fillStyle = cfg.skinColor;
  ctx.beginPath();
  ctx.arc(0, 0, 35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap / top styles
  drawHair(ctx, cfg);

  // Eyes (blink naturally every ~3.4s)
  const blinkCycle = (t * 0.9 + (cfg.name ? cfg.name.length * 0.37 : 0)) % 3.4;
  const isBlinking = blinkCycle > 3.26 && expression !== "shocked" && expression !== "scared";
  drawFace(ctx, expression, speaking, isBlinking, t, cfg);

  // Glasses accessory
  if (cfg.accessory === "glasses") {
    outlineStyle(ctx, 3);
    ctx.fillStyle = "rgba(226,232,240,0.22)";
    ctx.beginPath();
    ctx.arc(4, -2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(24, -2, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(14.5, -2);
    ctx.moveTo(-6, -3);
    ctx.lineTo(-22, -6);
    ctx.stroke();
  }

  // Sweat drop when scared/worried/running
  if (expression === "scared" || expression === "worried" || pose === "run") {
    ctx.save();
    const dropY = -12 + ((t * 24) % 10);
    ctx.fillStyle = "#38bdf8";
    outlineStyle(ctx, 2.2);
    ctx.beginPath();
    ctx.moveTo(-21, dropY - 8);
    ctx.quadraticCurveTo(-15, dropY + 2, -21, dropY + 4);
    ctx.quadraticCurveTo(-27, dropY + 2, -21, dropY - 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 7. Front arm + held prop
  ctx.save();
  const shX = Math.sin(bodyLean) * 76 - 2;
  ctx.translate(shX, shoulderY + 12);

  if (pose === "shush") {
    // Bent arm bringing finger up to lips
    outlineStyle(ctx, 4);
    ctx.strokeStyle = "#0b0d12";
    ctx.fillStyle = cfg.topColor;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(14, 18);
    ctx.lineTo(24, -22);
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = cfg.topColor;
    ctx.lineWidth = 7;
    ctx.stroke();
    // Hand + index finger
    outlineStyle(ctx, 3);
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath();
    ctx.arc(24, -24, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(25, -28);
    ctx.lineTo(25, -42);
    ctx.lineWidth = 5;
    ctx.stroke();
  } else {
    let frontAngle = -0.18 + armSwing * 0.028;
    if (pose === "point" || (prop === "flashlight" && flashlightOn)) {
      frontAngle = -1.28;
    } else if (pose === "sneak") {
      frontAngle = -0.55 + armSwing * 0.018;
    } else if (prop === "radio") {
      frontAngle = -0.95;
    } else if (prop === "crowbar") {
      frontAngle = -0.45 + armSwing * 0.02;
    }

    const handPos = drawArm(ctx, 0, 0, frontAngle, cfg.topColor, cfg.skinColor, 54);
    if (prop && prop !== "none") {
      drawProp(ctx, prop, handPos.x, handPos.y, frontAngle, flashlightOn, t, customPropImg);
    }
  }
  ctx.restore();

  ctx.restore();
}

function drawLeg(ctx, x0, y0, x1, y1, pantsColor, shoeColor, bent) {
  outlineStyle(ctx, 4.2);
  // Pants segment
  ctx.save();
  ctx.beginPath();
  if (bent) {
    const midX = (x0 + x1) / 2 + 16;
    const midY = (y0 + y1) / 2 - 4;
    ctx.moveTo(x0, y0);
    ctx.lineTo(midX, midY);
    ctx.lineTo(x1, y1);
  } else {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  ctx.lineWidth = 19;
  ctx.strokeStyle = "#0b0d12";
  ctx.stroke();
  ctx.lineWidth = 11.5;
  ctx.strokeStyle = pantsColor;
  ctx.stroke();
  ctx.restore();

  // Shoe
  outlineStyle(ctx, 3.8);
  ctx.fillStyle = shoeColor || "#1e293b";
  ctx.beginPath();
  ctx.ellipse(x1 + 7, y1 + 2, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawArm(ctx, x0, y0, angle, sleeveColor, skinColor, len = 54) {
  const x1 = x0 + Math.sin(angle) * -len;
  const y1 = y0 + Math.cos(angle) * len;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = 17;
  ctx.strokeStyle = "#0b0d12";
  ctx.stroke();
  ctx.lineWidth = 9.5;
  ctx.strokeStyle = sleeveColor;
  ctx.stroke();

  // Hand circle
  outlineStyle(ctx, 3.4);
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(x1, y1, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return { x: x1, y: y1 };
}

function drawHair(ctx, cfg) {
  outlineStyle(ctx, 4.2);
  ctx.fillStyle = cfg.hairColor || "#141820";
  const style = cfg.hairStyle || "spiky";

  if (style === "spiky") {
    ctx.beginPath();
    ctx.arc(0, -2, 36, Math.PI * 0.92, Math.PI * 2.02);
    ctx.lineTo(26, -18);
    ctx.lineTo(14, -24);
    ctx.lineTo(18, -38);
    ctx.lineTo(2, -28);
    ctx.lineTo(-8, -40);
    ctx.lineTo(-16, -24);
    ctx.lineTo(-30, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === "side_part") {
    ctx.beginPath();
    ctx.arc(0, -3, 36, Math.PI * 0.88, Math.PI * 2.02);
    ctx.quadraticCurveTo(18, -16, -8, -14);
    ctx.quadraticCurveTo(-24, -12, -33, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === "ponytail" || style === "bob" || style === "long_wavy") {
    ctx.beginPath();
    ctx.arc(0, -2, 36, Math.PI * 0.82, Math.PI * 2.04);
    ctx.quadraticCurveTo(14, -20, -10, -15);
    ctx.quadraticCurveTo(-28, -8, -32, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (cfg.accessory === "headband") {
      ctx.strokeStyle = cfg.accentColor || "#ffffff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -2, 34, Math.PI * 1.18, Math.PI * 1.62);
      ctx.stroke();
    }
  } else if (style === "elder_cap" || cfg.accessory === "cap") {
    // Side hair at temples
    ctx.fillStyle = cfg.hairColor || "#94a3b8";
    ctx.beginPath();
    ctx.arc(-26, 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cap dome
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(0, -10, 35, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cap brim
    ctx.beginPath();
    ctx.moveTo(8, -12);
    ctx.lineTo(48, -10);
    ctx.lineTo(42, -3);
    ctx.lineTo(-35, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === "messy") {
    ctx.beginPath();
    ctx.arc(0, -4, 37, Math.PI * 0.9, Math.PI * 2.05);
    ctx.lineTo(24, -15);
    ctx.lineTo(8, -22);
    ctx.lineTo(-4, -14);
    ctx.lineTo(-22, -20);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawFace(ctx, expression, speaking, isBlinking, t, cfg) {
  const eyeLx = 5;
  const eyeRx = 23;
  const eyeY = -2;

  // Eyes
  if (isBlinking) {
    outlineStyle(ctx, 3.2);
    ctx.beginPath();
    ctx.moveTo(eyeLx - 5, eyeY);
    ctx.lineTo(eyeLx + 5, eyeY);
    ctx.moveTo(eyeRx - 5, eyeY);
    ctx.lineTo(eyeRx + 5, eyeY);
    ctx.stroke();
  } else {
    const wide = expression === "scared" || expression === "shocked";
    const rX = wide ? 7.2 : 6.0;
    const rY = wide ? 8.6 : 7.0;

    outlineStyle(ctx, 2.8);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(eyeLx, eyeY, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(eyeRx, eyeY, rX * 0.92, rY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupils
    const pupilR = wide ? 2.1 : 2.9;
    ctx.fillStyle = "#0b0d12";
    ctx.beginPath();
    ctx.arc(eyeLx + 1.8, eyeY + 0.5, pupilR, 0, Math.PI * 2);
    ctx.arc(eyeRx + 1.6, eyeY + 0.5, pupilR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrows
  outlineStyle(ctx, 3.0);
  ctx.beginPath();
  if (expression === "worried" || expression === "scared" || expression === "crying" || expression === "heartbroken") {
    ctx.moveTo(eyeLx - 6, eyeY - 11);
    ctx.lineTo(eyeLx + 5, eyeY - 14);
    ctx.moveTo(eyeRx - 5, eyeY - 14);
    ctx.lineTo(eyeRx + 6, eyeY - 11);
  } else if (expression === "determined" || expression === "angry") {
    ctx.moveTo(eyeLx - 6, eyeY - 13);
    ctx.lineTo(eyeLx + 6, eyeY - 9);
    ctx.moveTo(eyeRx - 6, eyeY - 9);
    ctx.lineTo(eyeRx + 6, eyeY - 13);
  } else if (expression === "shocked") {
    ctx.moveTo(eyeLx - 5, eyeY - 16);
    ctx.lineTo(eyeLx + 5, eyeY - 16);
    ctx.moveTo(eyeRx - 5, eyeY - 16);
    ctx.lineTo(eyeRx + 5, eyeY - 16);
  } else {
    ctx.moveTo(eyeLx - 5, eyeY - 12);
    ctx.lineTo(eyeLx + 5, eyeY - 12);
    ctx.moveTo(eyeRx - 5, eyeY - 12);
    ctx.lineTo(eyeRx + 5, eyeY - 12);
  }
  ctx.stroke();

  // Animated teardrops for crying / heartbroken expressions
  if (expression === "crying" || expression === "heartbroken") {
    ctx.save();
    ctx.fillStyle = "#7dd3fc";
    outlineStyle(ctx, 2.0);
    const ty = expression === "crying" ? (t * 28) % 24 : 4;
    [eyeLx, eyeRx].forEach((ex, i) => {
      const yPos = eyeY + 8 + ((ty + i * 9) % 24);
      ctx.beginPath();
      ctx.moveTo(ex, yPos - 5);
      ctx.quadraticCurveTo(ex + 4.5, yPos + 3, ex, yPos + 5);
      ctx.quadraticCurveTo(ex - 4.5, yPos + 3, ex, yPos - 5);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  // Soft rosy blush for romantic expressions
  if (expression === "blush" || expression === "gentle_smile") {
    ctx.save();
    ctx.fillStyle = "rgba(244, 114, 182, 0.42)";
    ctx.beginPath();
    ctx.ellipse(eyeLx - 4, eyeY + 11, 7.5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeRx + 4, eyeY + 11, 7.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Elder stubble if elder_cap
  if (cfg.hairStyle === "elder_cap") {
    ctx.fillStyle = "rgba(100,116,139,0.35)";
    ctx.beginPath();
    ctx.arc(10, 16, 16, 0.1, Math.PI - 0.2);
    ctx.fill();
  }

  // Mouth (with real-time procedural lip-sync when speaking)
  const mouthX = 14;
  const mouthY = 15;
  outlineStyle(ctx, 3.0);

  if (speaking) {
    const open = 3.5 + Math.abs(Math.sin(t * 17.5)) * 5.5;
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY, 6.5, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === "scared" || expression === "worried" || expression === "crying" || expression === "heartbroken") {
    // Sad downturned curve or trembling mouth
    if (expression === "crying" || expression === "heartbroken") {
      ctx.beginPath();
      ctx.moveTo(mouthX - 7, mouthY + 4);
      ctx.quadraticCurveTo(mouthX, mouthY - 3, mouthX + 7, mouthY + 4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mouthX - 8, mouthY + 2);
      ctx.quadraticCurveTo(mouthX - 4, mouthY - 3, mouthX, mouthY + 2);
      ctx.quadraticCurveTo(mouthX + 4, mouthY - 3, mouthX + 8, mouthY + 2);
      ctx.stroke();
    }
  } else if (expression === "blush" || expression === "gentle_smile") {
    ctx.beginPath();
    ctx.moveTo(mouthX - 7, mouthY - 1);
    ctx.quadraticCurveTo(mouthX, mouthY + 6, mouthX + 8, mouthY - 1);
    ctx.stroke();
  } else if (expression === "shocked") {
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 1, 5.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === "determined" || expression === "angry") {
    ctx.beginPath();
    ctx.moveTo(mouthX - 7, mouthY + 2);
    ctx.lineTo(mouthX + 8, mouthY - 1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(mouthX - 6, mouthY);
    ctx.quadraticCurveTo(mouthX + 1, mouthY + 4, mouthX + 7, mouthY);
    ctx.stroke();
  }
}

function drawProp(ctx, prop, x, y, armAngle, flashlightOn, t, customPropImg = null) {
  ctx.save();
  ctx.translate(x, y);
  outlineStyle(ctx, 3.2);

  if (customPropImg) {
    ctx.drawImage(customPropImg, -26, -34, 62, 62);
    ctx.restore();
    return;
  }

  if (prop === "flashlight") {
    ctx.rotate(-0.15);
    // Volumetric light beam when on
    if (flashlightOn) {
      ctx.save();
      const flicker = 0.92 + Math.sin(t * 23) * 0.04;
      const grad = ctx.createLinearGradient(22, 0, 440, 0);
      grad.addColorStop(0, `rgba(254, 249, 195, ${0.42 * flicker})`);
      grad.addColorStop(0.55, `rgba(254, 240, 138, ${0.14 * flicker})`);
      grad.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(22, -6);
      ctx.lineTo(440, -110);
      ctx.lineTo(440, 110);
      ctx.lineTo(22, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#334155";
    drawRoundedRect(ctx, -6, -6, 28, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flashlightOn ? "#fef08a" : "#94a3b8";
    drawRoundedRect(ctx, 18, -8, 8, 16, 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === "crowbar") {
    ctx.rotate(0.45);
    ctx.strokeStyle = "#0b0d12";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-4, 18);
    ctx.lineTo(8, -42);
    ctx.quadraticCurveTo(14, -56, 26, -46);
    ctx.stroke();
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (prop === "medkit") {
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, -16, 4, 34, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-3, 10, 8, 14);
    ctx.fillRect(-6, 13, 14, 8);
  } else if (prop === "water_bottle") {
    ctx.fillStyle = "#38bdf8";
    drawRoundedRect(ctx, -6, -18, 14, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-4, -23, 10, 5);
    ctx.strokeRect(-4, -23, 10, 5);
  } else if (prop === "radio") {
    ctx.fillStyle = "#1e293b";
    drawRoundedRect(ctx, -8, -16, 18, 28, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -16);
    ctx.lineTo(4, -36);
    ctx.stroke();
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(-4, -12, 10, 6);
  } else if (prop === "umbrella") {
    ctx.strokeStyle = "#0b0d12";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -138); ctx.stroke();
    ctx.fillStyle = "rgba(186, 230, 253, 0.55)";
    ctx.beginPath(); ctx.arc(0, -130, 68, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (prop === "bouquet") {
    ctx.fillStyle = "#15803d";
    ctx.beginPath(); ctx.moveTo(-4, 14); ctx.lineTo(-18, -20); ctx.lineTo(18, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    [[-10, -24], [0, -30], [10, -24]].forEach(([rx, ry]) => {
      ctx.fillStyle = "#e11d48";
      ctx.beginPath(); ctx.arc(rx, ry, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  } else if (prop === "ring_box") {
    ctx.fillStyle = "#881337";
    drawRoundedRect(ctx, -14, -14, 28, 24, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(0, -4, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === "letter") {
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, -16, -12, 32, 22, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(0, 2); ctx.lineTo(16, -12); ctx.stroke();
  } else if (prop === "coffee_cup") {
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, -10, -14, 20, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#92400e";
    ctx.fillRect(-10, -6, 20, 8);
  }
  ctx.restore();
}

/**
 * Draw either a blurred dark silhouette zombie (signature background threat)
 * or a detailed grey-green foreground zombie.
 */
export function drawZombie(ctx, opts = {}) {
  const {
    x = 1300,
    y = 760,
    scale = 1.0,
    facing = -1,
    silhouette = true,
    uniform = "normal", // normal | guard
    t = 0,
    seed = 0,
  } = opts;

  const phase = t * 2.4 + seed * 1.9;
  const sway = Math.sin(phase) * 0.08;
  const step = Math.sin(phase) * 14;
  const bob = Math.abs(Math.sin(phase)) * -4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  if (silhouette) {
    ctx.filter = "blur(4.5px)";
    ctx.fillStyle = "#090b10";
    ctx.strokeStyle = "#090b10";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Legs
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(-7, -86 + bob);
    ctx.lineTo(-10 - step, -4);
    ctx.moveTo(7, -86 + bob);
    ctx.lineTo(10 + step, -4);
    ctx.stroke();

    // Hunched torso
    ctx.save();
    ctx.translate(0, -86 + bob);
    ctx.rotate(0.18 + sway);
    drawRoundedRect(ctx, -23, -78, 46, 82, 14);
    ctx.fill();

    // Outstretched zombie arms
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(8, -64);
    ctx.lineTo(74, -56 + Math.sin(phase) * 5);
    ctx.moveTo(10, -54);
    ctx.lineTo(68, -42 - Math.sin(phase) * 5);
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(8, -108, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Detailed grey-green zombie
    outlineStyle(ctx, 4.2);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    drawLeg(ctx, -8, -86 + bob, -10 - step, -4, "#1f2937", "#111827", false);
    drawLeg(ctx, 8, -86 + bob, 10 + step, -4, "#1f2937", "#111827", false);

    ctx.save();
    ctx.translate(0, -86 + bob);
    ctx.rotate(0.2 + sway);

    // Ragged clothes torso (or security guard uniform!)
    ctx.fillStyle = uniform === "guard" ? "#1e3a8a" : "#374151";
    drawRoundedRect(ctx, -24, -78, 48, 82, 12);
    ctx.fill();
    ctx.stroke();

    if (uniform === "guard") {
      // Gold security badge + shoulder epaulette
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(10, -56, 5.5, 0, Math.PI * 2);
      ctx.fill();
      outlineStyle(ctx, 2.5);
      ctx.stroke();
    }

    // Outstretched arms
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#0b0d12";
    ctx.beginPath();
    ctx.moveTo(8, -62);
    ctx.lineTo(72, -52 + Math.sin(phase) * 5);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.strokeStyle = uniform === "guard" ? "#1e40af" : "#7c8f7a";
    ctx.stroke();

    // Head
    outlineStyle(ctx, 4.2);
    ctx.fillStyle = uniform === "guard" ? "#a3b5a0" : "#8da38b";
    ctx.beginPath();
    ctx.arc(10, -108, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (uniform === "guard") {
      // Security cap on zombie head
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(10, -118, 33, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -118);
      ctx.lineTo(54, -116);
      ctx.lineTo(48, -109);
      ctx.lineTo(-22, -114);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Hollow dark sockets + milky white eyes (eerie zombie gaze)
    if (uniform === "guard") {
      ctx.fillStyle = "#f8fafc";
      outlineStyle(ctx, 3);
      ctx.beginPath();
      ctx.arc(16, -108, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(31, -108, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(16, -110, 6.5, 0, Math.PI * 2);
      ctx.arc(31, -110, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(18, -110, 2.2, 0, Math.PI * 2);
      ctx.arc(32, -110, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Open mouth
    ctx.fillStyle = "#1f1215";
    ctx.beginPath();
    ctx.ellipse(23, -94, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
