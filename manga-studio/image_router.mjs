/**
 * Manga Studio v2 — 4-Tier Waterfall Image Router with Strict Per-Video Style Lock
 *
 * Priority Waterfall ($0 API cost):
 *   Tier 1: flow_nb3     (Google Flow Pro · Nano Banana 3 · 1K · 0 credits · styleGroup: flow_anime_ln)
 *   Tier 2: flow_nb21    (Google Flow Pro · Nano Banana 2.1 · 1376x768 · 0 credits · styleGroup: flow_anime_ln)
 *   Tier 3: flow_nb2lite (Google Flow Pro · Nano Banana 2 Lite · 1376x768 · 0 credits · styleGroup: flow_manhwa_soft)
 *   Tier 4: local_sdxl   (Local RTX 3050 6GB · Animagine XL 4.0 Opt on D:\AI-Manga-Local · unlimited · styleGroup: local_animagine_xl4)
 *
 * Per-Video Style-Lock Policy:
 *   - Every video locks to ONE tier with sufficient remaining daily quota for ALL panels of that episode.
 *   - NEVER mixes different styleGroups (e.g., Flow Anime vs Flow Lite Manhwa vs Local SDXL) in the same video!
 *   - Only flow_nb3 <-> flow_nb21 share the same styleGroup (flow_anime_ln, ~95% identical light-novel anime style)
 *     for emergency mid-episode continuation if explicitly enabled (--allow-same-group).
 *
 * CLI Usage:
 *   node image_router.mjs status
 *   node image_router.mjs plan --panels 40 [--episode EP01] [--force-tier local_sdxl]
 *   node image_router.mjs mark-used --tier flow_nb3 --count 24
 *   node image_router.mjs mark-exhausted --tier flow_nb3 [--reason "Daily limit reached"]
 *   node image_router.mjs reset-today
 *   node image_router.mjs run-local --jobs <jobs.json> [--steps 26] [--width 1216] [--height 688]
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const STUDIO_DIR = path.dirname(fileURLToPath(import.meta.url));
const QUOTA_FILE = path.join(STUDIO_DIR, "quota_state.json");
const LOCAL_BASE = process.env.MANGA_LOCAL_DIR || "D:\\AI-Manga-Local";
const LOCAL_PYTHON = path.join(LOCAL_BASE, ".venv", process.platform === "win32" ? "Scripts" : "bin", process.platform === "win32" ? "python.exe" : "python");
const LOCAL_SCRIPT = fs.existsSync(path.join(LOCAL_BASE, "local_anime_gen.py"))
  ? path.join(LOCAL_BASE, "local_anime_gen.py")
  : path.join(STUDIO_DIR, "local_anime_gen.py");
const LOCAL_MODEL = path.join(LOCAL_BASE, "models", "animagine-xl-4.0-opt.safetensors");

export const TIERS = [
  {
    id: "flow_nb3",
    rank: 1,
    label: "Google Flow · Nano Banana 3 (1K)",
    provider: "flow",
    flowModelName: "Nano Banana 3",
    styleGroup: "flow_anime_ln",
    dailySoftCap: 90,
    batchSize: 4,
    creditsCost: 0,
    aspectRatio: "16:9",
    resolution: "1344x756",
    trimCornerBleed: true,
    avgSecPerImg: 14,
    qualityScore: 9.8,
  },
  {
    id: "flow_nb21",
    rank: 2,
    label: "Google Flow · Nano Banana 2.1",
    provider: "flow",
    flowModelName: "Nano Banana 2.1",
    styleGroup: "flow_anime_ln",
    dailySoftCap: 360,
    batchSize: 4,
    creditsCost: 0,
    aspectRatio: "16:9",
    resolution: "1376x768",
    trimCornerBleed: true,
    avgSecPerImg: 22,
    qualityScore: 9.9,
  },
  {
    id: "flow_nb2lite",
    rank: 3,
    label: "Google Flow · Nano Banana 2 Lite",
    provider: "flow",
    flowModelName: "Nano Banana 2 Lite",
    styleGroup: "flow_manhwa_soft",
    dailySoftCap: 500,
    batchSize: 4,
    creditsCost: 0,
    aspectRatio: "16:9",
    resolution: "1376x768",
    trimCornerBleed: true,
    avgSecPerImg: 12,
    qualityScore: 9.5,
  },
  {
    id: "local_sdxl",
    rank: 4,
    label: "Local RTX 3050 · Animagine XL 4.0 Opt",
    provider: "local",
    flowModelName: null,
    styleGroup: "local_animagine_xl4",
    dailySoftCap: Infinity,
    batchSize: 1,
    creditsCost: 0,
    aspectRatio: "16:9",
    resolution: "1024x576",
    trimCornerBleed: false,
    avgSecPerImg: 42,
    qualityScore: 8.8,
  },
];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function isLocalReady() {
  return fs.existsSync(LOCAL_PYTHON) && fs.existsSync(LOCAL_SCRIPT) && fs.existsSync(LOCAL_MODEL);
}

export function loadQuotaState() {
  const today = todayKey();
  const fresh = () => ({
    date: today,
    tiers: Object.fromEntries(
      TIERS.map((t) => [t.id, { used: 0, exhausted: false, reason: "" }])
    ),
    episodeLocks: {},
  });

  if (!fs.existsSync(QUOTA_FILE)) {
    const s = fresh();
    saveQuotaState(s);
    return s;
  }
  try {
    const data = JSON.parse(fs.readFileSync(QUOTA_FILE, "utf-8"));
    if (data.date !== today) {
      const s = fresh();
      saveQuotaState(s);
      return s;
    }
    for (const t of TIERS) {
      if (!data.tiers[t.id]) data.tiers[t.id] = { used: 0, exhausted: false, reason: "" };
    }
    if (!data.episodeLocks) data.episodeLocks = {};
    return data;
  } catch {
    const s = fresh();
    saveQuotaState(s);
    return s;
  }
}

export function saveQuotaState(state) {
  fs.mkdirSync(path.dirname(QUOTA_FILE), { recursive: true });
  fs.writeFileSync(QUOTA_FILE, JSON.stringify(state, null, 2), "utf-8");
}

export function remainingForTier(tier, state) {
  const st = state.tiers[tier.id] || { used: 0, exhausted: false };
  if (st.exhausted) return 0;
  if (!Number.isFinite(tier.dailySoftCap)) return Infinity;
  return Math.max(0, tier.dailySoftCap - (st.used || 0));
}

/**
 * Selects ONE locked model tier for an entire episode so visuals are 100% style-consistent.
 */
export function selectEpisodeTier(requiredPanels, opts = {}) {
  const state = loadQuotaState();
  const { episodeId = "", forceTier = "", allowSameGroupFallback = true, allowLocal = false } = opts;

  if (forceTier) {
    const chosen = TIERS.find((t) => t.id === forceTier);
    if (!chosen) throw new Error(`Unknown tier: ${forceTier}`);
    if (chosen.provider === "local" && !isLocalReady()) {
      throw new Error("Local RTX 3050 engine is not installed yet at D:\\AI-Manga-Local");
    }
    return buildLockResult(chosen, requiredPanels, state, episodeId, allowSameGroupFallback);
  }

  // If this episode was already locked today and its locked tier still has capacity, keep it locked!
  if (episodeId && state.episodeLocks[episodeId]) {
    const prevId = state.episodeLocks[episodeId].tierId;
    const prevTier = TIERS.find((t) => t.id === prevId);
    if (prevTier && prevTier.provider === "flow" && remainingForTier(prevTier, state) >= requiredPanels) {
      return buildLockResult(prevTier, requiredPanels, state, episodeId, allowSameGroupFallback);
    }
  }

  // FLOW-FIRST WATERFALL: exhaust ALL 3 Google Flow tiers (NB 3 -> NB 2.1 -> NB 2 Lite) before ever touching Local GPU!
  const flowTiers = TIERS.filter((t) => t.provider === "flow");
  for (const tier of flowTiers) {
    const rem = remainingForTier(tier, state);
    if (rem >= requiredPanels) {
      return buildLockResult(tier, requiredPanels, state, episodeId, allowSameGroupFallback);
    }
  }

  // If any Flow tier is not yet marked exhausted (soft cap buffer), still prefer Flow over Local!
  const anyNonExhaustedFlow = flowTiers.find((t) => !(state.tiers[t.id] && state.tiers[t.id].exhausted));
  if (anyNonExhaustedFlow) {
    return buildLockResult(anyNonExhaustedFlow, requiredPanels, state, episodeId, allowSameGroupFallback);
  }

  // ALL 3 FLOW TIERS EXHAUSTED -> Require explicit user approval before switching to Local RTX GPU!
  const localTier = TIERS.find((t) => t.id === "local_sdxl");
  if (allowLocal && isLocalReady()) {
    return buildLockResult(localTier, requiredPanels, state, episodeId, false);
  }
  return {
    episodeId: episodeId || "(unnamed)",
    requiredPanels,
    lockedTier: null,
    needsUserApproval: true,
    localReady: isLocalReady(),
    message:
      "ALL_FLOW_TIERS_EXHAUSTED: Đã dùng hết hạn mức cả 3 model Google Flow (NB 3, NB 2.1, NB 2 Lite) hôm nay. Hãy thông báo và hỏi ý kiến người dùng trước khi chuyển sang vẽ ảnh bằng GPU Local RTX 3050 (--allow-local)!",
  };
}

function buildLockResult(tier, requiredPanels, state, episodeId, allowSameGroupFallback) {
  const sameGroupBackup = allowSameGroupFallback
    ? TIERS.filter(
        (t) =>
          t.id !== tier.id &&
          t.styleGroup === tier.styleGroup &&
          remainingForTier(t, state) > 0
      ).map((t) => t.id)
    : [];

  const result = {
    episodeId: episodeId || "(unnamed)",
    requiredPanels,
    lockedTier: tier.id,
    label: tier.label,
    provider: tier.provider,
    flowModelName: tier.flowModelName,
    styleGroup: tier.styleGroup,
    trimCornerBleed: tier.trimCornerBleed,
    remainingBeforeRun: remainingForTier(tier, state),
    recommendedBatchMode: tier.provider === "flow" ? `x${tier.batchSize}` : "local_batch",
    estMinutes: Number(((requiredPanels * tier.avgSecPerImg) / 60).toFixed(1)),
    sameStyleGroupEmergencyFallback: sameGroupBackup,
    forbiddenMixGroups: TIERS.filter((t) => t.styleGroup !== tier.styleGroup).map((t) => t.id),
  };

  if (episodeId) {
    state.episodeLocks[episodeId] = {
      tierId: tier.id,
      styleGroup: tier.styleGroup,
      requiredPanels,
      lockedAt: new Date().toISOString(),
    };
    saveQuotaState(state);
  }
  return result;
}

export function runLocalBatch(jobsPath, extraArgs = []) {
  if (!isLocalReady()) {
    throw new Error(`Local engine not ready. Missing one of:\n - ${LOCAL_PYTHON}\n - ${LOCAL_SCRIPT}\n - ${LOCAL_MODEL}`);
  }
  const res = spawnSync(LOCAL_PYTHON, [LOCAL_SCRIPT, "--batch", jobsPath, ...extraArgs], {
    stdio: "inherit",
    env: {
      ...process.env,
      HF_HOME: path.join(LOCAL_BASE, "hf_cache"),
      HUGGINGFACE_HUB_CACHE: path.join(LOCAL_BASE, "hf_cache", "hub"),
    },
  });
  if (res.status !== 0) {
    throw new Error(`local_anime_gen.py failed with exit code ${res.status}`);
  }
}

// CLI entrypoint
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isMain) {
  const cmd = process.argv[2] || "status";
  const argVal = (flag, fb = "") => {
    const i = process.argv.indexOf(flag);
    return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fb;
  };

  if (cmd === "status") {
    const state = loadQuotaState();
    const localOk = isLocalReady();
    console.log(`\n=== MANGA STUDIO IMAGE ROUTER (${state.date}) ===`);
    console.log(`Local RTX 3050 Engine: ${localOk ? "READY (Animagine XL 4.0 Opt)" : "NOT INSTALLED / DOWNLOADING"}`);
    console.log("");
    for (const t of TIERS) {
      const st = state.tiers[t.id];
      const rem = remainingForTier(t, state);
      const capStr = Number.isFinite(t.dailySoftCap) ? `${st.used}/${t.dailySoftCap} (rem: ${rem})` : `${st.used}/∞`;
      const avail = t.provider === "local" ? (localOk ? "READY" : "INSTALLING") : (st.exhausted ? "EXHAUSTED" : "AVAILABLE");
      console.log(`  [Tier ${t.rank}] ${t.id.padEnd(13)} | ${avail.padEnd(10)} | ${capStr.padEnd(20)} | style=${t.styleGroup} | ${t.label}`);
    }
    console.log("");
  } else if (cmd === "plan") {
    const panels = Number(argVal("--panels", "36"));
    const episodeId = argVal("--episode", "");
    const forceTier = argVal("--force-tier", "");
    const allowLocal = process.argv.includes("--allow-local");
    const plan = selectEpisodeTier(panels, { episodeId, forceTier, allowLocal });
    console.log(JSON.stringify(plan, null, 2));
  } else if (cmd === "mark-used") {
    const tierId = argVal("--tier");
    const count = Number(argVal("--count", "1"));
    const state = loadQuotaState();
    if (!state.tiers[tierId]) throw new Error(`Unknown tier: ${tierId}`);
    state.tiers[tierId].used += count;
    saveQuotaState(state);
    console.log(`Updated ${tierId}: used=${state.tiers[tierId].used}`);
  } else if (cmd === "mark-exhausted") {
    const tierId = argVal("--tier");
    const reason = argVal("--reason", "Daily quota limit reached");
    const state = loadQuotaState();
    if (!state.tiers[tierId]) throw new Error(`Unknown tier: ${tierId}`);
    state.tiers[tierId].exhausted = true;
    state.tiers[tierId].reason = reason;
    saveQuotaState(state);
    console.log(`Marked ${tierId} as EXHAUSTED for ${state.date}: ${reason}`);
  } else if (cmd === "reset-today") {
    if (fs.existsSync(QUOTA_FILE)) fs.unlinkSync(QUOTA_FILE);
    loadQuotaState();
    console.log("Reset today's quota state.");
  } else if (cmd === "run-local") {
    const jobs = argVal("--jobs");
    if (!jobs) throw new Error("Missing --jobs <jobs.json>");
    const extra = [];
    for (const f of ["--steps", "--width", "--height", "--cfg", "--seed"]) {
      const v = argVal(f);
      if (v) extra.push(f, v);
    }
    runLocalBatch(jobs, extra);
  } else {
    console.error(`Unknown command: ${cmd}`);
    process.exit(1);
  }
}
