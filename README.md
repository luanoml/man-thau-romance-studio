# Màn Thầu Romance Studio 2D (v1.1.0 — VN + JP) — Antigravity Skill & Plugin

Bộ **Antigravity Plugin + Skill + 2D Engine trọn gói** giúp tự động sản xuất video truyện kể hoạt hình **2D/2.5D Full HD 1080p dài ~30 phút** cho cả **thị trường Việt Nam (Màn Thầu Radio)** lẫn **thị trường Nhật Bản (スカッと / 朗読・寝落ち)**:

- **Kịch bản tự động chuẩn 30 phút (6 chương · 36 phân cảnh, không câu giờ):**
  - 🇻🇳 **Tiếng Việt (`lang: "vi"`):** `7.200–7.800` từ — Hiện đại hả hê lật kèo, Cổ đại xuyên không, Trọng sinh, Trung đại kỳ ảo, Chữa lành.
  - 🇯🇵 **Tiếng Nhật (`lang: "ja"` · Mới ở v1.1.0):** `9.500–10.200` ký tự — Thể loại **「スカッと系」(hả hê lật kèo)**, **「ざまぁ」**, **「修羅場」** & **「朗読・寝落ち」(truyện đọc ru ngủ)**.
- **Giọng đọc tự nhiên miễn phí tích hợp sẵn:**
  - 🇻🇳 **Ngọc Linh (VieNeu-TTS)**
  - 🇯🇵 **`ja-JP-NanamiNeural`**, **`ja-JP-KeitaNeural`**, **`en-US-AvaMultilingualNeural::ja`** (Edge Neural) + nhạc nền tùy biến (`romance` / `ancient` Ngũ Cung / `tense`) chuẩn hóa `-14 LUFS`.
- **Engine 2D độc lập (`studio/`)**: 65+ bối cảnh (24 bối cảnh ngôn tình, cổ đại, trung đại, hiện đại, hoa anh đào, lá ngân hạnh, cầu tuyết...), đa dạng kiểu tóc/trang phục/đạo cụ & hiệu ứng ánh sáng/hạt.
- **Quy trình vẽ tranh 16:9 bằng ChatGPT / Nano Banana 3** nhúng trực tiếp làm cảnh mở/kết Ken Burns.
- **Tạo Thumbnail toàn khung sáng tạo (không khung mẫu trắng):** Tự nạp font tiếng Việt (`Playfair Display`, `Dancing Script`, `Lora`, `Baloo 2`) và **font tiếng Nhật (`Shippori Mincho`, `Noto Serif JP`, `Zen Maru Gothic`, `Klee One`)**.
- **Xuất phụ đề `.srt` và đồng bộ chính xác mốc thời gian 6 chương vào `SEO-YouTube.txt`** (hỗ trợ cả mẫu SEO Việt & Nhật, Tags ≤ 500 ký tự).

---

## Cách cài sang tài khoản / máy Antigravity khác (chỉ 1 câu nói!)

Khi sang tài khoản hoặc máy tính mới, bạn chỉ cần gửi link GitHub của repo này cho Antigravity và nhắn:

> **"Hãy cài plugin/skill từ link GitHub này vào Antigravity cho tôi: https://github.com/luanoml/man-thau-romance-studio.git"**

### Sau khi cài xong — ví dụ câu lệnh sản xuất ngay

**1. Làm kênh Việt Nam (Màn Thầu Radio):**
> *"Làm 3 tập truyện ngôn tình hiện đại hả hê lật kèo dài 30 phút (giọng Ngọc Linh)"*

**2. Làm kênh Nhật Bản (Thị trường スカッと / 朗読):**
> *"Dùng skill `man-thau-romance-studio` ở chế độ Nhật Bản (`lang: "ja"`), viết giúp tôi 2 tập truyện thể loại スカッと (lật kèo nhà chồng / công sở) dài chuẩn ~30 phút (~9.800 ký tự tiếng Nhật), giọng `ja-JP-NanamiNeural`, vẽ tranh 16:9 bằng ChatGPT, làm thumbnail toàn khung font tiếng Nhật và xuất MP4 + SRT + SEO tiếng Nhật."*

### Hoặc cài thủ công bằng 2 dòng lệnh

**Trên Windows (PowerShell):**
```powershell
git clone https://github.com/luanoml/man-thau-romance-studio.git "$env:USERPROFILE\.gemini\config\plugins\man-thau-romance-studio"
cd "$env:USERPROFILE\.gemini\config\plugins\man-thau-romance-studio\studio"
.\SETUP-WINDOWS.bat
```

**Trên macOS / Linux:**
```bash
git clone https://github.com/luanoml/man-thau-romance-studio.git ~/.gemini/config/plugins/man-thau-romance-studio
cd ~/.gemini/config/plugins/man-thau-romance-studio/studio
chmod +x setup.sh && ./setup.sh
```

---

## Cấu trúc gói

```text
man-thau-romance-studio/
├── plugin.json                         # Manifest chuẩn Antigravity Plugin (v1.1.0 VN + JP)
├── rules/AGENTS.md                     # Quy tắc luôn bật (VN Ngọc Linh / JP ja-JP-NanamiNeural, 30 phút, full-bleed)
├── skills/man-thau-romance-studio/
│   ├── SKILL.md                        # Sổ tay vận hành chi tiết cho Antigravity Agent (VN + JP Mode)
│   ├── references/                     # Danh mục 65+ bối cảnh, nhân vật, đạo cụ, FX & chuẩn Thumbnail/SEO
│   └── scripts/                        # Script dựng truyện (VI/JA), vẽ thumbnail (VN/JP fonts), đồng bộ SEO & render batch
├── studio/                             # Mã nguồn sạch của Survival Studio 2D (không chứa API key hay video nặng)
├── install-windows.ps1                 # Bộ cài tự động 1 chạm cho Windows
└── install.sh                          # Bộ cài tự động 1 chạm cho macOS/Linux
```

## Bảo mật
Repo này **không chứa bất kỳ API key, mật khẩu hay file `.ai-config.json` cá nhân nào**. Toàn bộ dữ liệu riêng tư được chặn tự động trong `.gitignore`.
