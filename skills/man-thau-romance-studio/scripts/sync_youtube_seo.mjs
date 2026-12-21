/**
 * Portable YouTube SEO Generator & Exact SRT Chapter Synchronizer (v1.1.0 — Supports VI & JA).
 *
 * Usage:
 *   node sync_youtube_seo.mjs --manifest path/to/seo.json
 *
 * Manifest fields per item:
 *   - lang: "vi" (default) | "ja"
 *   - projectPath, releaseDir, slug, ytTitle, hook, tags, hashtags, channelHandle
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const mIdx = args.indexOf("--manifest");
if (mIdx === -1 || !args[mIdx + 1]) {
  console.error("Usage: node sync_youtube_seo.mjs --manifest <seo.json>");
  process.exit(1);
}
const specs = JSON.parse(fs.readFileSync(args[mIdx + 1], "utf-8"));

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function parseSrtTimes(srtPath) {
  if (!fs.existsSync(srtPath)) return null;
  const txt = fs.readFileSync(srtPath, "utf-8");
  const blocks = txt.trim().split(/\r?\n\r?\n+/);
  const starts = [];
  for (const b of blocks) {
    const m = b.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2}),(\d{3})/);
    if (m) {
      const st = +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
      const en = +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000;
      starts.push({ st, en });
    }
  }
  return starts;
}

for (const sp of specs) {
  const proj = JSON.parse(fs.readFileSync(sp.projectPath, "utf-8"));
  const isJa = (sp.lang || proj.lang || "vi") === "ja";
  fs.mkdirSync(sp.releaseDir, { recursive: true });
  const srtPath = path.join(sp.releaseDir, `${sp.slug}.srt`);
  const srtTimes = parseSrtTimes(srtPath);

  const chapters = [];
  let cursor = 0;
  for (let i = 0; i < proj.scenes.length; i++) {
    const sc = proj.scenes[i];
    const startSec = srtTimes && srtTimes[i] ? srtTimes[i].st : cursor;
    if (sc.dayBanner && sc.dayBanner.title) {
      chapters.push(`${fmtTime(i === 0 ? 0 : startSec)} ${sc.dayBanner.title}`);
    }
    cursor += sc.duration || 30;
  }
  const totalDur = srtTimes && srtTimes.length ? srtTimes[srtTimes.length - 1].en : cursor;

  let tagStr = "";
  for (const t of sp.tags || []) {
    const cand = tagStr ? `${tagStr}, ${t}` : t;
    if (cand.length <= 490) tagStr = cand;
  }

  const voice = proj.tts?.voice || (isJa ? "ja-JP-NanamiNeural" : "Ngọc Linh");
  const handle = sp.channelHandle || (isJa ? "スカッと朗読劇場" : "Màn Thầu Radio (@manthauradio)");

  const content = isJa
    ? `====================================================================
YOUTUBE SEO メタデータ — ${handle}
====================================================================

1) タイトル (TITLE):
${sp.ytTitle}

2) 概要欄 (DESCRIPTION):
${sp.hook}

🎧 ナレーション：${voice} · 2D/2.5Dオリジナルイラスト
⏱️ 再生時間：${fmtTime(totalDur)} ${srtTimes ? "（SRT字幕から自動同期済み）" : "（レンダリング前推定）"}

📌 チャプター（目次）:
${chapters.join("\n")}

💖 ご視聴ありがとうございます！${handle}では、スカッとする逆転劇・感動ストーリー・寝落ち用朗読を毎週お届けしています。
👉 気に入っていただけたら「高評価」「チャンネル登録」「通知オン」をぜひよろしくお願いします！
💬 どのシーンが一番スカッとしましたか？コメント欄で教えてくださいね！

${sp.hashtags || "#スカッと #スカッとする話 #朗読 #逆転劇 #寝落ち #2Dアニメ"}

3) YOUTUBE タグ (${tagStr.length}/500文字):
${tagStr}
`
    : `====================================================================
BỘ THÔNG TIN ĐĂNG YOUTUBE CHUẨN SEO — ${handle.toUpperCase()}
====================================================================

1) TIÊU ĐỀ VIDEO (TITLE):
${sp.ytTitle}

2) MÔ TẢ VIDEO (DESCRIPTION):
${sp.hook}

🎧 Giọng đọc truyền cảm: ${voice} (VieNeu-TTS) · Minh họa 2D/2.5D độc quyền
⏱️ Thời lượng: ${fmtTime(totalDur)} ${srtTimes ? "(đồng bộ chính xác từ file .srt)" : "(ước tính trước khi render)"}

📌 MỤC LỤC CHƯƠNG (CHAPTERS):
${chapters.join("\n")}

💖 Chào mừng bạn đến với thế giới truyện ngôn tình 2D của ${handle}!
👉 Đừng quên bấm ĐĂNG KÝ KÊNH, LIKE và bật CHUÔNG THÔNG BÁO để đón nghe các câu chuyện Ngôn Tình Hiện Đại Lật Kèo, Cổ Đại Xuyên Không, Trọng Sinh và Chữa Lành dài 30 phút cực cuốn mỗi tuần nhé!

${sp.hashtags || "#ManThauRadio #NgonTinh2D #TruyenAudio #NgonTinhHE"}

3) THẺ TAG YOUTUBE (${tagStr.length}/500 ký tự):
${tagStr}
`;

  const outSeo = path.join(sp.releaseDir, "SEO-YouTube.txt");
  fs.writeFileSync(outSeo, content, "utf-8");
  console.log(`WROTE SEO [${isJa ? "JA" : "VI"}] (${srtTimes ? "EXACT SRT" : "EST"}): ${outSeo} | dur=${fmtTime(totalDur)} | tags=${tagStr.length} chars`);
}
