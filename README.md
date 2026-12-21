# Màn Thầu Romance Studio 2D — Antigravity Skill & Plugin

Bộ **Antigravity Plugin + Skill + 2D Engine trọn gói** giúp tự động sản xuất video truyện ngôn tình / kể chuyện hoạt hình **2D/2.5D Full HD 1080p dài ~30 phút** theo phong cách **Màn Thầu Radio** (`@manthauradio`):

- **Kịch bản tự động chuẩn 30 phút** (~7.200–7.800 chữ, 6 chương · 36 phân cảnh, không câu giờ): Hiện đại hả hê lật kèo, Cổ đại xuyên không, Trọng sinh, Trung đại kỳ ảo, Chữa lành.
- **Giọng đọc tiếng Việt tự nhiên Ngọc Linh (VieNeu-TTS)** + nhạc nền tùy biến (`romance` / `ancient` Ngũ Cung / `tense`) + chuẩn hóa âm thanh `-14 LUFS`.
- **Engine 2D độc lập (`studio/`)**: 65+ bối cảnh (24 bối cảnh ngôn tình, cổ đại, trung đại, hiện đại mới nhất), đa dạng kiểu tóc/trang phục/đạo cụ (violin, mèo cam, kính gọng vàng, sáo ngọc, sách, máy ảnh...) & hiệu ứng ánh sáng/hạt (`sunbeams`, `fireflies`, `autumn_leaves`, `snow_gentle`, `starfall`, `petals`, `warm_bokeh`, `rain_heavy`).
- **Quy trình vẽ tranh 16:9 bằng ChatGPT / Nano Banana 3** nhúng trực tiếp làm cảnh mở/kết Ken Burns.
- **Tạo Thumbnail toàn khung sáng tạo** (không dùng khung mẫu trắng, tự động nạp font tiếng Việt & QA trực quan).
- **Xuất phụ đề `.srt` và đồng bộ chính xác mốc thời gian 6 chương vào `SEO-YouTube.txt`** (Title, Description, Tags ≤ 500 ký tự).

---

## Cách cài sang tài khoản / máy Antigravity khác (chỉ 1 câu nói!)

Khi sang tài khoản hoặc máy tính mới, bạn chỉ cần gửi link GitHub của repo này cho Antigravity và nhắn đúng một câu:

> **"Hãy cài plugin/skill từ link GitHub này vào Antigravity cho tôi: `https://github.com/luanoml/man-thau-romance-studio.git`"**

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

*(Hoặc chạy thẳng `install-windows.ps1` / `install.sh` sau khi tải repo về.)*

---

## Cấu trúc gói

```text
man-thau-romance-studio/
├── plugin.json                         # Manifest chuẩn Antigravity Plugin
├── rules/AGENTS.md                     # Quy tắc thương hiệu luôn bật (giọng Ngọc Linh, 30 phút, thumbnail toàn khung)
├── skills/man-thau-romance-studio/
│   ├── SKILL.md                        # Sổ tay vận hành chi tiết cho Antigravity Agent
│   ├── references/                     # Danh mục 65+ bối cảnh, nhân vật, đạo cụ, FX & chuẩn Thumbnail/SEO
│   └── scripts/                        # Script dựng truyện, vẽ thumbnail, đồng bộ SEO & render hàng loạt
├── studio/                             # Mã nguồn sạch của Survival Studio 2D (không chứa API key hay video nặng)
├── install-windows.ps1                 # Bộ cài tự động 1 chạm cho Windows
└── install.sh                          # Bộ cài tự động 1 chạm cho macOS/Linux
```

## Bảo mật
Repo này **không chứa bất kỳ API key, mật khẩu hay file `.ai-config.json` cá nhân nào**. Toàn bộ dữ liệu riêng tư được chặn tự động trong `.gitignore`.
