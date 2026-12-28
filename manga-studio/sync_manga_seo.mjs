/**
 * Manga Douga YouTube SEO Generator (ほわきゅん恋まんが style · JP + VN).
 * Reads exact chapter start timings from <slug>.chapters.json produced by render_manga_video.mjs.
 *
 * Usage:
 *   node sync_manga_seo.mjs --manifest <seo_manifest.json>
 */
import fs from "node:fs";
import path from "node:path";

const mIdx = process.argv.indexOf("--manifest");
if (mIdx === -1 || !process.argv[mIdx + 1]) {
  console.error("Usage: node sync_manga_seo.mjs --manifest <seo.json>");
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(process.argv[mIdx + 1], "utf-8"));

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

for (const item of manifest) {
  const isJa = (item.lang || "ja") === "ja";
  const chapJsonPath = path.join(item.releaseDir, `${item.slug}.chapters.json`);
  let chapters = [];
  let durSec = 1800;
  let exact = false;

  if (fs.existsSync(chapJsonPath)) {
    const data = JSON.parse(fs.readFileSync(chapJsonPath, "utf-8"));
    chapters = data.chapters || [];
    durSec = data.durationSec || 1800;
    exact = true;
  }

  const chapterLines = chapters.map((c, idx) => `${idx === 0 ? "00:00" : fmtTime(c.startSec)} ${c.title}`).join("\n");
  const tagsStr = (item.tags || []).join(", ");

  // Enforce YouTube hard limit: video titles MUST be <= 100 characters (warn & smart-trim if exceeded)
  const MAX_YT_TITLE = 100;
  let safeTitle = (item.ytTitle || "").trim();
  if (safeTitle.length > MAX_YT_TITLE) {
    console.warn(`WARNING: ytTitle exceeded ${MAX_YT_TITLE} chars (${safeTitle.length}) -> trimming safely.`);
    const cut = safeTitle.slice(0, MAX_YT_TITLE - 1);
    const lastSpace = isJa ? -1 : cut.lastIndexOf(" ");
    safeTitle = (lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[\s—–\-:,、。]+$/, "") + "…";
  }

  let body;
  if (isJa) {
    body = [
      `=== YOUTUBE TITLE (タイトル · ${safeTitle.length}/100 chars) ===`,
      safeTitle,
      "",
      "=== DESCRIPTION (概要欄) ===",
      item.hook,
      "",
      ...(chapterLines ? ["📖 チャプター（目次）", chapterLines, ""] : []),
      "💬 あなたの心に響いたシーンやスカッとした瞬間を、ぜひコメントで教えてください！",
      "👍 チャンネル登録と高評価が、次のオリジナル漫画動画を制作する大きな力になります。",
      "🔔 通知オンで、最新ストーリーをいち早くお楽しみください✨",
      "",
      "※当チャンネルの動画はオリジナル創作コンテンツです。",
      "🔸 登場する人物・団体・名称はすべて架空のものです。",
      "🔸 シナリオ・イラスト・構成はすべてオリジナルで制作しています。",
      "🔸 音声は複数の合成音声を使用しています。",
      "",
      item.hashtags || "#恋愛漫画 #胸キュン漫画 #スカッと漫画 #漫画動画",
      "",
      `=== TAGS (${tagsStr.length} chars) ===`,
      tagsStr,
    ].join("\n");
  } else {
    body = [
      `=== TIÊU ĐỀ YOUTUBE (${safeTitle.length}/100 ký tự) ===`,
      safeTitle,
      "",
      "=== MÔ TẢ VIDEO ===",
      item.hook,
      "",
      ...(chapterLines ? ["📖 MỤC LỤC CHƯƠNG", chapterLines, ""] : []),
      "💬 Bạn thích khoảnh khắc lật kèo nào nhất? Hãy để lại bình luận phía dưới nhé!",
      "👍 Nhấn Đăng Ký và Like để ủng hộ kênh ra thêm nhiều tập truyện tranh ngôn tình mới mỗi tuần.",
      "🔔 Bật chuông thông báo để không bỏ lỡ tập mới nhất ✨",
      "",
      "※ Nội dung câu chuyện, nhân vật và tình tiết trong video đều là tác phẩm hư cấu giải trí.",
      "",
      item.hashtags || "#TruyenTranhNgonTinh #MangaNgonTinh #NgonTinhLatKeo #ManThauManga",
      "",
      `=== THẺ TAG (${tagsStr.length} ký tự) ===`,
      tagsStr,
    ].join("\n");
  }

  fs.mkdirSync(item.releaseDir, { recursive: true });
  const outPath = path.join(item.releaseDir, "SEO-YouTube.txt");
  fs.writeFileSync(outPath, body, "utf-8");
  console.log(`WROTE MANGA SEO [${isJa ? "JA" : "VN"}] (${exact ? "EXACT" : "EST"}): ${outPath} | title=${safeTitle.length}/100 | dur=${fmtTime(durSec)} | tags=${tagsStr.length} chars`);
}
