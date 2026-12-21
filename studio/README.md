# Survival Studio 2D — Bản Độc Lập (Standalone)

Phần mềm tự động tạo video hoạt hình 2D sinh tồn (`1080p MP4 + Thumbnail 1280x720 + Phụ đề .SRT`), tích hợp:
- **41 bối cảnh 2D sinh tồn dựng sẵn + AI tự vẽ bối cảnh SVG 2D mới** theo mô tả kịch bản (`✨ AI vẽ nền mới` trong tab Cảnh).
- **AI tự tạo nhân vật phụ & đồ dùng mới theo kịch bản:** Bấm **`✨ AI tự tạo nhân vật phụ từ kịch bản`** và **`✨ AI vẽ đồ`** trong tab **Nhân vật** để tạo vô hạn nhân vật & vật phẩm 2D (ống nghiệm thuốc giải, bình cứu hỏa, dao rựa, loa...).
- **AI thiết kế 3 phương án Thumbnail CTR cao:** Bấm **`✨ AI tạo 3 phương án Thumbnail hút view`** trong tab **Thumb** để gợi ý sẵn 3 góc giật tít + tông ánh sáng (Đỏ cảnh báo / Xanh độc tố / Xanh băng giá / Vàng kịch tính).
- **Tăng tốc render bằng GPU tự động:** Tự nhận diện phần cứng **NVIDIA NVENC (`h264_nvenc`) / Intel QuickSync (`h264_qsv`) / AMD AMF (`h264_amf`)** + xuất khung hình Canvas trực tiếp tốc độ cao (>45 FPS).
- **Đạo diễn AI linh hoạt (BYOK):** hỗ trợ tự nhập API Key của **Google Gemini**, **OpenAI / ChatGPT** (hoặc bất kỳ API tương thích như OpenRouter/DeepSeek/Ollama), **Anthropic Claude** — hoặc dùng mặc định **Chế độ Miễn phí (0đ)** không cần API Key.
- **Giọng đọc tự nhiên 3 ngôn ngữ miễn phí:** **Tiếng Việt** (`VieNeu-TTS 48kHz` 25 giọng + Clone giọng mẫu 3–8 giây + Edge Neural), **Tiếng Anh Mỹ (`en-US`)** và **Tiếng Nhật (`ja-JP`)** Neural HD.

Hoàn toàn độc lập — copy đi bất kỳ máy Windows, macOS, Linux hay VPS Docker nào đều chạy được.

---

## Cách 1: Cài đặt & chạy trên Windows (nhanh nhất)

### Yêu cầu trước khi cài
- **Node.js 20+** (https://nodejs.org)
- **FFmpeg** (cài nhanh bằng PowerShell: `winget install Gyan.FFmpeg`)
- **Google Chrome** hoặc **Microsoft Edge** (có sẵn trên Windows)
- **uv** (khuyên dùng, tự tải Python 3.12 chuẩn: `irm https://astral.sh/uv/install.ps1 | iex`) hoặc Python 3.10–3.12

### Cài đặt (chỉ làm 1 lần)
1. Giải nén thư mục `survival-studio` vào bất kỳ đâu.
2. Click đúp **`SETUP-WINDOWS.bat`** (đợi 1–2 phút để cài `playwright-core` và `VieNeu-TTS`).

### Sử dụng hằng ngày
- Click đúp **`START-STUDIO.bat`** → trình duyệt tự mở tại `http://127.0.0.1:4177`.

---

## Cách 2: Cài đặt trên Linux / macOS / VPS (không dùng Docker)

```bash
chmod +x setup.sh start.sh
./setup.sh
./start.sh
```

---

## Cách 3: Triển khai 1 lệnh lên bất kỳ VPS / Server nào bằng Docker

Khuyến nghị VPS tối thiểu **4 vCPU / 8GB RAM** để VieNeu-TTS + Chromium render 1080p mượt.

```bash
# 1. Tạo file .env và đặt mật khẩu truy cập từ xa
cp .env.example .env
# Sửa STUDIO_PASSWORD=mat-khau-cua-ban trong file .env

# 2. Build và chạy ngầm 24/7
docker compose up -d --build
```

Sau khi chạy xong, truy cập từ mọi thiết bị tại: `http://<IP-VPS>:4177` (trình duyệt sẽ hỏi `STUDIO_USER` / `STUDIO_PASSWORD` bạn đã đặt trong `.env`).

---

## Truy cập từ điện thoại / từ xa (khi chạy trên máy tính ở nhà)

1. Mở file `.env` (tạo từ `.env.example`):
   ```env
   HOST=0.0.0.0
   PORT=4177
   STUDIO_USER=admin
   STUDIO_PASSWORD=mat-khau-manh-cua-ban
   ```
2. Khởi động lại `START-STUDIO.bat`:
   - **Cùng Wi-Fi:** Mở link `http://<IP-LAN>:4177` hiện trên cửa sổ đen.
   - **Từ bất kỳ đâu ngoài nhà:** Dùng **Tailscale** (riêng tư, miễn phí) hoặc **Cloudflare Tunnel** (`cloudflared tunnel --url http://127.0.0.1:4177`).

---

## Render hàng loạt bằng dòng lệnh (CLI)

```bash
node cli.mjs projects/demo-benh-vien.json --out output/video.mp4 --thumb output/thumb.png --fps 30
```
