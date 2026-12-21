/**
 * survival-studio · engine/custom-assets.js
 * Safe SVG sanitizer & synchronous image cache for AI-generated Custom Backgrounds (1920x1080)
 * and Custom Props (120x120). Works identically in Web Studio UI & headless capture.html.
 */

const imageCache = new Map();

export function sanitizeSvg(rawSvg) {
  let s = String(rawSvg || "").trim();
  const match = s.match(/<svg[\s\S]*<\/svg>/i);
  if (match) s = match[0];
  if (!/^<svg/i.test(s)) return "";
  // Strip unsafe tags and inline event handlers
  s = s
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
  if (!/xmlns\s*=/i.test(s)) {
    s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return s;
}

function getOrLoadImage(cacheKey, item) {
  if (!item) return null;
  let src = "";
  if (item.dataUrl || item.imageUrl) {
    src = String(item.dataUrl || item.imageUrl).trim();
  } else if (item.svg) {
    const clean = sanitizeSvg(item.svg);
    if (!clean) return null;
    src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
  }
  if (!src) return null;

  const existing = imageCache.get(cacheKey);
  if (existing && existing.src === src) {
    return existing.loaded ? existing.img : null;
  }

  if (typeof Image === "undefined") return null;
  const img = new Image();
  img.crossOrigin = "anonymous";
  const entry = { src, img, loaded: false, promise: null };
  entry.promise = new Promise((resolve) => {
    img.onload = () => {
      entry.loaded = true;
      resolve(img);
    };
    img.onerror = () => resolve(null);
  });
  img.src = src;
  imageCache.set(cacheKey, entry);
  return entry.loaded ? img : null;
}

export async function preloadCustomAssets(project) {
  const promises = [];
  const bgs = project?.customBackgrounds || {};
  for (const [id, bg] of Object.entries(bgs)) {
    const key = `bg:${id}`;
    getOrLoadImage(key, bg);
    const e = imageCache.get(key);
    if (e && e.promise) promises.push(e.promise);
  }
  const props = project?.customProps || {};
  for (const [id, pr] of Object.entries(props)) {
    const key = `prop:${id}`;
    getOrLoadImage(key, pr);
    const e = imageCache.get(key);
    if (e && e.promise) promises.push(e.promise);
  }
  if (promises.length) {
    await Promise.all(promises);
  }
}

export function getCustomBackgroundImage(bgId, project) {
  const bg = project?.customBackgrounds?.[bgId];
  if (!bg) return null;
  return getOrLoadImage(`bg:${bgId}`, bg);
}

export function getCustomPropImage(propId, project) {
  const pr = project?.customProps?.[propId];
  if (!pr) return null;
  return getOrLoadImage(`prop:${propId}`, pr);
}
