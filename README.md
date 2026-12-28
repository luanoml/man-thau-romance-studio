# Màn Thầu Manga & Romance Studio v2.0 (VN + JP · GPU NVENC) — Antigravity Skill & Plugin

Bộ **Antigravity Plugin + Skill + Manga Studio v2 Engine trọn gói** giúp tự động sản xuất video **truyện tranh Anime Full-Color (chuẩn `人生に瞬くヒカリ` / `ほわきゅん恋まんが`) Full HD 1080p 30fps** cho cả **thị trường Việt Nam (Màn Thầu Manga)** lẫn **thị trường Nhật Bản (スカッと恋まんが)** với chi phí API ảnh **0đ**:

- **Kiến trúc 2 lớp & Phụ đề điện ảnh cỡ lớn (+30%):**
  - **Không dùng bong bóng chữ** (mặc định `textMode: "subtitle"`) để khoe trọn **100% tranh Anime đẹp**, bỏ hoàn toàn thẻ intro ngắt quãng giữa chừng.
  - Phụ đề điện ảnh **cỡ to rõ (+30%: `49–52px` VN `Be Vietnam Pro` · `50–54px` JP `Noto Sans JP`)**, cân đều 1–2 dòng trên nền tối đáy mềm: **Trắng viền mềm** cho lời kể và **Vàng kem ấm (`“...”` / `「...」`)** cho lời thoại. *(Vẫn bật lại bóng thoại dọc Nhật bằng `--text-mode bubble` nếu muốn).*
- **Chuyển động 30fps siêu mượt + Tăng tốc GPU NVIDIA `h264_nvenc`:**
  - Nhịp đổi cảnh chuẩn kênh triệu view **5–10 giây/cảnh** (`xfade 0.35s`), lấy mẫu siêu phân giải **4K (`3840×2160`) → 1080p 30fps** loại bỏ triệt để hiện tượng giật hình khi zoom/pan.
  - **Gộp 1 lượt render GPU duy nhất** (Ken Burns + phụ đề cùng lúc, 3 worker song song) — nhanh gấp **1.6× thời gian thực** trên RTX 3050!
- **Giọng kể đơn ngôi thứ nhất truyền cảm (tự nhiên, miễn phí 100%):**
  - 🇻🇳 **Tiếng Việt (`vi`):** **`Ngọc Linh`** (`VieNeu-TTS` offline).
  - 🇯🇵 **Tiếng Nhật (`ja`):** **`ja-JP-NanamiNeural`** (`Edge Neural`).
- **Bộ định tuyến tạo ảnh 4 tầng 0đ + Khóa phong cách theo từng tập (`manga-studio/image_router.mjs`):**
  1. **Tầng 1 (`flow_nb3`):** Google Flow Pro · `Nano Banana 3 (1K)` · `0 tín dụng` · hệ nét `flow_anime_ln` (~90 ảnh/ngày).
  2. **Tầng 2 (`flow_nb21`):** Google Flow Pro · `Nano Banana 2.1` (`1376×768`) · `0 tín dụng` · cùng hệ nét `flow_anime_ln` (~360 ảnh/ngày).
  3. **Tầng 3 (`flow_nb2lite`):** Google Flow Pro · `Nano Banana 2 Lite` (`1376×768`) · `0 tín dụng` · hệ nét `flow_manhwa_soft` (~500 ảnh/ngày).
  4. **Tầng 4 (`local_sdxl`):** **Vẽ Local bằng GPU NVIDIA** (`Animagine XL 4.0 Opt` nén `int8` chỉ ăn **~2.7 GB VRAM**, chạy gọn trên RTX 3050 6GB trở lên) · **∞ không giới hạn · 0 watermark**.
  - **Khóa phong cách từng tập:** Tự chọn 1 tầng đủ hạn mức cho toàn bộ tập, **tuyệt đối không trộn chéo** các model lệch nét trong cùng 1 video.
- **Thumbnail chuẩn từng thị trường + SEO YouTube khớp đúng giây `.srt`** (tiêu đề luôn `< 100` ký tự, không ghi `"Tập"` cho tập lẻ):
  - 🇻🇳 **Kênh Việt (`vi`):** **Thumbnail Poster 1 tranh toàn khung nghệ thuật** (`compose_fullbleed_thumbs.mjs` — nhân vật một bên, chữ nhiều font `Dancing Script` + `Playfair Display` + `Lora` nổi tự nhiên không khung hộp, gắn nhẹ `✦ Màn Thầu Radio ✦`).
  - 🇯🇵 **Kênh Nhật (`ja`):** **Thumbnail Manga 3 khung** (`compose_manga_thumb.mjs` — cột chữ dọc vàng chuẩn `ほわきゅん恋まんが`).

---

## Cách mang sang tài khoản / máy Antigravity khác (chỉ 1 câu nói!)

Sang tài khoản hoặc máy tính mới, bạn chỉ cần gửi link repo này cho Antigravity và nhắn:

> **"Hãy cài plugin/skill từ link GitHub này vào Antigravity cho tôi: https://github.com/luanoml/man-thau-romance-studio.git"**

### Ví dụ câu lệnh sản xuất ngay sau khi cài
- **Kênh Việt Nam:**
  > *"Làm 1 tập truyện tranh ngôn tình hiện đại lật kèo dài 18 phút theo chuẩn Manga v2 (giọng Ngọc Linh, phụ đề điện ảnh to rõ, nhịp cắt 5–10s)"*
- **Kênh Nhật Bản:**
  > *"Làm 1 tập truyện thị trường Nhật Bản thể loại スカッと dài 15 phút theo chuẩn Manga v2 (giọng ja-JP-NanamiNeural, phụ đề Nhật điện ảnh, GPU NVENC)"*

### Hoặc cài thủ công nhanh (Windows PowerShell)
```powershell
git clone https://github.com/luanoml/man-thau-romance-studio.git "$env:USERPROFILE\.gemini\config\plugins\man-thau-romance-studio"
cd "$env:USERPROFILE\.gemini\config\plugins\man-thau-romance-studio"
.\install-windows.ps1
```

---

## Cấu trúc gói v2.0

```text
man-thau-romance-studio/
├── plugin.json                         # Manifest chuẩn Antigravity Plugin (v2.0.0)
├── rules/AGENTS.md                     # Quy tắc sản xuất v2 luôn bật (VN + JP, sub +30%, 30fps GPU, khóa phong cách)
├── skills/man-thau-romance-studio/
│   ├── SKILL.md                        # Sổ tay vận hành trọn gói Manga Studio v2 (VN + JP)
│   ├── references/                     # Tài liệu tham chiếu Thumbnail & SEO
│   └── scripts/                        # Các script hỗ trợ dựng truyện & SEO
├── manga-studio/                       # Engine Manga Douga v2 di động (không hardcode đường dẫn!)
│   ├── image_router.mjs                # Bộ định tuyến ảnh 4 tầng khóa phong cách theo từng tập
│   ├── convert_to_v2.mjs               # Chuyển kịch bản + tranh -> JSON v2 nhịp cắt 5-10s (sub điện ảnh)
│   ├── render_manga_v2.mjs             # Engine 30fps 4K->1080p gộp 1 lượt GPU NVENC + phụ đề +30%
│   ├── tts_multi.py                    # Giọng đơn Ngọc Linh (VieNeu-TTS) & ja-JP-NanamiNeural (Edge)
│   ├── compose_manga_thumb.mjs         # Tạo Thumbnail Manga 3 khung (VN + JP)
│   ├── sync_manga_seo.mjs              # Xuất SEO-YouTube.txt khớp giây thực tế
│   └── local_anime_gen.py              # Script vẽ Local GPU Animagine XL 4.0 Opt (nén int8 ~2.7GB VRAM)
├── studio/                             # Bộ cài môi trường Node.js (Playwright) + Python (VieNeu-TTS / Edge-TTS)
├── install-windows.ps1                 # Cài 1 chạm trên Windows
└── install.sh                          # Cài 1 chạm trên macOS/Linux
```

## Bảo mật
Repo hoàn toàn sạch — **không chứa bất kỳ API key, cookie, mật khẩu, model nặng hay video cá nhân nào**.
