/**
 * survival-studio · engine/renderer.js
 * Pure deterministic 2D Survival Story Renderer (1920x1080).
 * Works identically inside the live Web Studio browser preview AND headless Playwright MP4 capture.
 */

import { DEFAULT_MASCOT, PRESET_CAST, drawCharacter, drawZombie } from "./characters.js";
import { drawRomanceCharacter } from "./characters-romance.js";
import { drawBackground } from "./backgrounds.js";
import { getCustomBackgroundImage, getCustomPropImage } from "./custom-assets.js";
import {
  drawCharacterPill,
  drawDayBanner,
  drawRuleHeader,
  drawInfographic,
  drawABPoll,
  drawCaptionBar,
} from "./overlays.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Compute cumulative timeline [start, end] for every scene in a story project.
 */
export function computeTimeline(project) {
  const scenes = project?.scenes || [];
  let cursor = 0;
  const items = scenes.map((sc, index) => {
    const dur = Math.max(1.5, Number(sc.duration) || 5.0);
    const start = cursor;
    const end = cursor + dur;
    cursor = end;
    return { ...sc, index, start, end, duration: dur };
  });
  return {
    totalDuration: Math.max(1, cursor),
    scenes: items,
  };
}

/**
 * Resolve character appearance from channel mascot + project cast + built-in presets.
 */
export function resolveActorSpec(actorRef, project) {
  const mascot = { ...DEFAULT_MASCOT, ...(project?.channel?.mascot || {}) };
  if (!actorRef || actorRef === "hero" || actorRef === mascot.id) {
    return mascot;
  }
  const customCast = project?.cast || {};
  if (customCast[actorRef]) {
    return { ...DEFAULT_MASCOT, ...customCast[actorRef] };
  }
  if (PRESET_CAST[actorRef]) {
    return { ...DEFAULT_MASCOT, ...PRESET_CAST[actorRef] };
  }
  return mascot;
}

/**
 * Render one exact deterministic frame at timestamp `t` (seconds) onto a 1920x1080 2D canvas context.
 */
export function renderStoryFrame(ctx, project, t, options = {}) {
  const W = 1920;
  const H = 1080;
  const { showCaptions = Boolean(project?.settings?.burnCaptions) } = options;

  const timeline = computeTimeline(project);
  const clampedT = Math.max(0, Math.min(timeline.totalDuration - 0.001, t));
  const scene = timeline.scenes.find((s) => clampedT >= s.start && clampedT < s.end) || timeline.scenes[timeline.scenes.length - 1];
  if (!scene) {
    ctx.fillStyle = "#0b0f17";
    ctx.fillRect(0, 0, W, H);
    return;
  }

  const localT = Math.max(0, clampedT - scene.start);
  const progress = clamp01(localT / scene.duration);

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Subtle anti-slideshow camera motion (zoom + drift + optional tense shake)
  const cam = scene.camera || {};
  const zoomStart = Number(cam.zoomStart ?? 1.0);
  const zoomEnd = Number(cam.zoomEnd ?? 1.045);
  const zoom = lerp(zoomStart, zoomEnd, easeInOutQuad(progress));
  const panX = lerp(Number(cam.panXStart ?? 0), Number(cam.panXEnd ?? 0), easeInOutQuad(progress));
  const panY = lerp(Number(cam.panYStart ?? 0), Number(cam.panYEnd ?? 0), easeInOutQuad(progress));
  const shakeAmp = Number(cam.shake ?? 0);
  const shakeX = shakeAmp ? Math.sin(clampedT * 41) * shakeAmp : 0;
  const shakeY = shakeAmp ? Math.cos(clampedT * 37) * shakeAmp : 0;

  ctx.save();
  ctx.translate(W / 2 + panX + shakeX, H / 2 + panY + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  // 1. Background (check AI-generated custom SVG background first, else built-in 41 backgrounds)
  const customBgImg = getCustomBackgroundImage(scene.background, project);
  if (customBgImg) {
    ctx.drawImage(customBgImg, 0, 0, W, H);
  } else {
    drawBackground(ctx, scene.background || "hospital_corridor", {
      t: clampedT,
      roomLabel: scene.roomLabel || "",
      floorLabel: scene.floorLabel || "",
      radioFreq: scene.radioFreq || "87.5",
      radioPlace: scene.radioPlace || "ĐỒI THÔNG",
      plate: scene.plate || "51K-2026",
    });
  }

  // 2. Zombies (drawn behind or alongside actors)
  const zombies = scene.zombies || [];
  zombies.forEach((z, zi) => {
    const zx = lerp(Number(z.x ?? 1350), Number(z.toX ?? z.x ?? 1350), progress);
    const zy = lerp(Number(z.y ?? 820), Number(z.toY ?? z.y ?? 820), progress);
    drawZombie(ctx, {
      x: zx,
      y: zy,
      scale: Number(z.scale ?? 1.0),
      facing: Number(z.facing ?? -1),
      silhouette: z.silhouette !== false,
      uniform: z.uniform || "normal",
      t: clampedT,
      seed: zi + scene.index * 3.1,
    });
  });

  // 3. Actors (collect head positions so intro pills never overlap any other character's face!)
  const isRomanceMode = project?.settings?.bgmMood === "romance" || project?.settings?.bgmMood === "ancient";
  const actors = scene.actors || [];
  const actorHeads = [];
  const pillQueue = [];
  actors.forEach((a, idx) => {
    const spec = resolveActorSpec(a.id, project);
    const ax = lerp(Number(a.x ?? 760), Number(a.toX ?? a.x ?? 760), progress);
    const ay = lerp(Number(a.y ?? 820), Number(a.toY ?? a.y ?? 820), progress);
    const aScale = Number(a.scale ?? 1.15);
    const isSpeaking = Boolean(a.speaking) || (scene.speakerId && scene.speakerId === a.id && localT > 0.2 && localT < scene.duration - 0.25);

    const propId = a.prop !== undefined ? a.prop : spec.prop;
    const drawFn = isRomanceMode || spec.artStyle === "romance" ? drawRomanceCharacter : drawCharacter;
    drawFn(ctx, spec, {
      x: ax,
      y: ay,
      scale: aScale,
      facing: Number(a.facing ?? 1),
      pose: a.pose || "idle",
      expression: a.expression || "calm",
      speaking: isSpeaking,
      prop: propId,
      customPropImg: getCustomPropImage(propId, project),
      flashlightOn: Boolean(a.flashlightOn),
      t: clampedT,
    });

    actorHeads.push({ idx, x: ax, headY: ay - 200 * aScale });
    if (a.showPill) {
      pillQueue.push({
        idx,
        x: ax,
        y: ay - 235 * aScale,
        name: a.pillName || spec.name,
        role: a.pillRole !== undefined ? a.pillRole : spec.role,
        color: spec.badgeColor || spec.topColor,
      });
    }
  });

  // Auto-resolve pill collisions against nearby taller characters' heads
  pillQueue.forEach((p) => {
    for (const h of actorHeads) {
      if (h.idx === p.idx) continue;
      if (Math.abs(h.x - p.x) < 210 && Math.abs(h.headY - (p.y - 45)) < 110) {
        p.y = Math.min(p.y, h.headY - 82);
      }
    }
    p.y = Math.max(210, p.y);
  });

  // 3b. Cinematic Atmospheric Scene FX (fire_alarm | glass_shatter | darkness | door_pound | rain_heavy | petals | warm_bokeh | flashback)
  drawSceneFx(ctx, scene.fx, clampedT, localT, W, H);

  // Subtle romantic atmospheric shimmer dust motes on all romance scenes
  if (isRomanceMode) {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const mx = ((i * 151 + clampedT * (14 + (i % 3) * 5)) % (W + 80)) - 40;
      const my = ((i * 89 + Math.sin(clampedT * 0.8 + i) * 26) % (H - 160)) + 60;
      const a = 0.16 + 0.14 * Math.sin(clampedT * 2.2 + i);
      ctx.fillStyle = i % 2 === 0 ? `rgba(255, 232, 242, ${a})` : `rgba(254, 240, 138, ${a})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2.5 + (i % 3) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore(); // End camera transform so UI overlays stay razor-sharp

  // 4. Character intro pills (if scene has a dayBanner, stagger pill entrance cleanly right after banner fades out)
  const pillDelay = scene.dayBanner ? Math.min(3.5, scene.duration * 0.35) : 0;
  if (localT >= pillDelay) {
    pillQueue.forEach((p) => {
      drawCharacterPill(ctx, { ...p, localT: localT - pillDelay, duration: Math.max(1.5, scene.duration - pillDelay), romance: isRomanceMode });
    });
  }

  // 5. Survival Rule Header / Romance Poetic Header
  if (scene.ruleHeader) {
    drawRuleHeader(ctx, {
      text: scene.ruleHeader,
      accent: scene.ruleAccent || (isRomanceMode ? "#fce7f3" : "#ffffff"),
      localT,
      romance: isRomanceMode,
    });
  }

  // 6. Infographic
  if (scene.infographic) {
    drawInfographic(ctx, { ...scene.infographic, localT });
  }

  // 7. Day Banner / Romance Chapter Card
  if (scene.dayBanner) {
    drawDayBanner(ctx, {
      title: typeof scene.dayBanner === "string" ? scene.dayBanner : scene.dayBanner.title,
      subtitle: typeof scene.dayBanner === "object" ? scene.dayBanner.subtitle : "",
      localT,
      duration: Math.min(scene.duration, 3.8),
      romance: isRomanceMode,
    });
  }

  // 8. Ending A/B Poll
  if (scene.poll) {
    drawABPoll(ctx, scene.poll, localT);
  }

  // 9. Optional burned-in dialogue captions
  if (showCaptions && scene.narration) {
    drawCaptionBar(ctx, scene.narration);
  }

  // 10. Clean cinematic cut fade-in / fade-out
  if (localT < 0.22) {
    ctx.fillStyle = `rgba(4, 6, 10, ${1 - localT / 0.22})`;
    ctx.fillRect(0, 0, W, H);
  } else if (scene.duration - localT < 0.22 && scene.index < timeline.scenes.length - 1) {
    ctx.fillStyle = `rgba(4, 6, 10, ${1 - (scene.duration - localT) / 0.22})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle channel watermark corner badge
  const chName = project?.channel?.name;
  if (chName) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.font = "800 22px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(chName.toUpperCase(), W - 40, 44);
    ctx.restore();
  }

  ctx.restore();
}

function drawSceneFx(ctx, fx, t, localT, W, H) {
  if (!fx) return;
  ctx.save();
  if (fx === "fire_alarm") {
    // Pulsing emergency red strobe light + ceiling alarm beacon
    const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
    ctx.fillStyle = `rgba(220, 38, 38, ${0.08 + pulse * 0.22})`;
    ctx.fillRect(0, 0, W, H);
    const rad = ctx.createRadialGradient(960, 140, 20, 960, 240, 680);
    rad.addColorStop(0, `rgba(248, 113, 113, ${0.42 * pulse})`);
    rad.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
  } else if (fx === "glass_shatter") {
    // Dramatic spiderweb cracks + flying glass shards across screen
    ctx.strokeStyle = "rgba(226, 232, 240, 0.72)";
    ctx.lineWidth = 3.5;
    const cx = 1120;
    const cy = 460;
    const rays = [[-360, -240], [-420, 80], [-210, 310], [180, 290], [410, 120], [340, -260], [60, -320]];
    rays.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * 0.5, cy + dy * 0.45);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();
    });
    // Animated shards falling
    ctx.fillStyle = "rgba(224, 242, 254, 0.58)";
    for (let i = 0; i < 18; i++) {
      const sx = cx + Math.sin(i * 2.1) * 320 + (localT * ((i % 2 ? 1 : -1) * 90));
      const sy = cy + Math.cos(i * 1.7) * 160 + localT * (140 + (i % 4) * 55);
      ctx.save();
      ctx.translate(sx, sy % H);
      ctx.rotate(t * 4 + i);
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 8);
      ctx.lineTo(-10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (fx === "darkness") {
    // Deep pitch-black basement atmosphere accentuating flashlights
    const dark = ctx.createRadialGradient(840, 680, 240, 960, 620, 980);
    dark.addColorStop(0, "rgba(2, 4, 8, 0.08)");
    dark.addColorStop(1, "rgba(2, 4, 8, 0.78)");
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, W, H);
  } else if (fx === "door_pound") {
    // Shockwave impact rings pounding against the left steel exit door
    const beat = (t * 1.65) % 1;
    ctx.strokeStyle = `rgba(248, 113, 113, ${(1 - beat) * 0.75})`;
    ctx.lineWidth = 7 * (1 - beat) + 2;
    ctx.beginPath();
    ctx.arc(315, 520, 45 + beat * 240, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(315, 520, 20 + beat * 150, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx === "rain_heavy") {
    ctx.strokeStyle = "rgba(191, 219, 254, 0.45)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 95; i++) {
      const x = ((i * 173 + t * 260) % (W + 180)) - 90;
      const y = ((i * 109 + t * 980) % (H + 140)) - 70;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 16, y + 46); ctx.stroke();
    }
  } else if (fx === "petals") {
    for (let i = 0; i < 36; i++) {
      const x = ((i * 167 + t * (48 + (i % 4) * 14) + Math.sin(t * 1.3 + i) * 55) % (W + 100)) - 50;
      const y = ((i * 97 + t * (52 + (i % 5) * 15)) % (H + 80)) - 40;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 1.6 + i);
      ctx.fillStyle = i % 2 === 0 ? "rgba(251, 207, 232, 0.85)" : "rgba(244, 114, 182, 0.75)";
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (fx === "warm_bokeh") {
    for (let i = 0; i < 20; i++) {
      const x = (i * 197 + Math.sin(t * 0.5 + i) * 40) % W;
      const y = (i * 113 + Math.cos(t * 0.4 + i) * 30) % H;
      ctx.fillStyle = i % 2 === 0 ? "rgba(253, 224, 71, 0.14)" : "rgba(244, 114, 182, 0.14)";
      ctx.beginPath(); ctx.arc(x, y, 22 + (i % 4) * 16, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fx === "flashback") {
    ctx.fillStyle = "rgba(120, 82, 46, 0.24)";
    ctx.fillRect(0, 0, W, H);
  } else if (fx === "snow_gentle") {
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 157 + Math.sin(t * 0.9 + i) * 42) % (W + 80)) - 40;
      const sy = ((i * 89 + t * (42 + (i % 4) * 14)) % (H + 60)) - 30;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + (i % 3) * 0.18})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.5 + (i % 4) * 1.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fx === "fireflies") {
    for (let i = 0; i < 34; i++) {
      const fxX = ((i * 179 + Math.sin(t * 0.8 + i * 1.3) * 75) % (W - 80)) + 40;
      const fxY = ((i * 107 + Math.cos(t * 0.65 + i) * 55) % (H - 160)) + 80;
      const pulse = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.4 + i));
      const g = ctx.createRadialGradient(fxX, fxY, 1, fxX, fxY, 22);
      g.addColorStop(0, `rgba(254, 240, 138, ${0.9 * pulse})`);
      g.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fxX, fxY, 22, 0, Math.PI * 2); ctx.fill();
    }
  } else if (fx === "sunbeams") {
    ctx.fillStyle = "rgba(254, 249, 195, 0.13)";
    for (let i = 0; i < 3; i++) {
      const ox = 220 + i * 440 + Math.sin(t * 0.4 + i) * 28;
      ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox + 210, 0); ctx.lineTo(ox - 120, H); ctx.lineTo(ox - 340, H); ctx.closePath(); ctx.fill();
    }
  } else if (fx === "autumn_leaves") {
    for (let i = 0; i < 36; i++) {
      const lx = ((i * 163 + t * (38 + (i % 4) * 12) + Math.sin(t * 1.1 + i) * 60) % (W + 100)) - 50;
      const ly = ((i * 93 + t * (48 + (i % 5) * 14)) % (H + 80)) - 40;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * 1.5 + i);
      ctx.fillStyle = i % 2 === 0 ? "rgba(250, 204, 21, 0.85)" : "rgba(234, 88, 12, 0.82)";
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (fx === "starfall") {
    for (let i = 0; i < 5; i++) {
      const p = ((t * 0.65 + i * 0.37) % 1);
      const sx = 420 + i * 310 - p * 480;
      const sy = 40 + (i % 3) * 90 + p * 260;
      const a = Math.sin(p * Math.PI);
      const lg = ctx.createLinearGradient(sx, sy, sx + 120, sy - 65);
      lg.addColorStop(0, `rgba(255, 255, 255, ${0.9 * a})`);
      lg.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.strokeStyle = lg; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 120, sy - 65); ctx.stroke();
    }
  }
  ctx.restore();
}
