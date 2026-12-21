/**
 * Portable YouTube SEO Generator & Exact SRT Chapter Synchronizer.
 *
 * Usage:
 *   node sync_youtube_seo.mjs --manifest path/to/seo.json
 *
 * Manifest JSON format (array of items):
 * [
 *   {
 *     "projectPath": "path/to/project.json",
 *     "releaseDir": "path/to/release-folder",
 *     "slug": "Video-File-Slug",
 *     "ytTitle": "Tiêu Đề Hấp Dẫn | Màn Thầu Radio",
 *     "hook": "Mô tả 2 đoạn cảm xúc...",
 *     "tags": ["Màn Thầu Radio", "truyện ngôn tình hiện đại", "..."],
 *     "hashtags": "#ManThauRadio #NgonTinhHienDai #NgonTinhHE",
 *     "channelHandle": "Màn Thầu Radio (@manthauradio)"
 *   }
 * ]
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

  const handle = sp.channelHandle || "Màn Thầu Radio (@manthauradio)";
  const voice = proj.tts?.voice || "Ngọc Linh";
  const content = `====================================================================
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
  console.log(`WROTE SEO (${srtTimes ? "EXACT SRT" : "EST"}): ${outSeo} | dur=${fmtTime(totalDur)} | tags=${tagStr.length} chars`);
}
