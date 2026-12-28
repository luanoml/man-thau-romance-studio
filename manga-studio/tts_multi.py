#!/usr/bin/env python3
"""
Multi-voice TTS engine for Manga Douga Studio (Japanese + Vietnamese).
- Japanese (ja): Parallel Microsoft Edge Neural TTS (ja-JP-NanamiNeural / ja-JP-KeitaNeural + pitch/rate cast).
- Vietnamese (vi): 100% OFFLINE Multi-Voice VieNeu-TTS v3 Turbo led by Ngọc Linh (narrator/heroine) +
  Minh Triết, Quang Sơn, Quỳnh Anh, Kim Thanh, Thái Sơn, Mai Anh, Thanh Bình!
"""
import asyncio
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

# Japanese Edge-TTS speaker presets
JA_EDGE_PRESETS = {
    "narrator":       {"voice": "ja-JP-NanamiNeural", "rate": "+4%", "pitch": "+0Hz"},
    "hero_female":    {"voice": "ja-JP-NanamiNeural", "rate": "+3%", "pitch": "+2Hz"},
    "hero_male":      {"voice": "ja-JP-KeitaNeural",  "rate": "+2%", "pitch": "+0Hz"},
    "male_lead":      {"voice": "ja-JP-KeitaNeural",  "rate": "+0%", "pitch": "-5Hz"},
    "villain_male":   {"voice": "ja-JP-KeitaNeural",  "rate": "+7%", "pitch": "+5Hz"},
    "villain_female": {"voice": "ja-JP-NanamiNeural", "rate": "+8%", "pitch": "+7Hz"},
    "elder_female":   {"voice": "ja-JP-NanamiNeural", "rate": "-3%", "pitch": "-8Hz"},
    "elder_male":     {"voice": "ja-JP-KeitaNeural",  "rate": "-5%", "pitch": "-11Hz"},
    "ally_female":    {"voice": "ja-JP-NanamiNeural", "rate": "+5%", "pitch": "+4Hz"},
    "ally_male":      {"voice": "ja-JP-KeitaNeural",  "rate": "+3%", "pitch": "-2Hz"},
}

# Vietnamese OFFLINE VieNeu-TTS multi-voice cast (100% cohesive Northern/Bắc storytelling & natural acting!)
VI_VIENEU_CAST = {
    "narrator":       "Ngọc Linh",   # Nữ · Bắc · Kể chuyện (ấm áp, truyền cảm)
    "hero_female":    "Ngọc Linh",   # Nữ · Bắc · Kể chuyện (nhất quán ngôi thứ nhất)
    "hero_male":      "Thiện Minh",  # ⭐ Nam · Bắc · Kể chuyện
    "male_lead":      "Thiện Minh",  # ⭐ Nam · Bắc · Kể chuyện (tổng tài ấm áp, trầm tĩnh)
    "villain_male":   "Hải Đăng",    # ⭐ Nam · Bắc · Tự nhiên (sắc cạnh, đối lập rõ với nam chính)
    "villain_female": "Trúc Ly",     # ⭐ Nữ · Bắc · Tự nhiên (trà xanh, sắc sảo)
    "elder_female":   "Quỳnh Anh",   # Nữ · Bắc · Đọc truyện
    "elder_male":     "Thanh Bình",  # Nam · Bắc · Kể chuyện (chững chạc)
    "ally_female":    "Ngọc Huyền",  # ⭐ Nữ · Bắc · Tự nhiên
    "ally_male":      "Quốc Tuấn",   # Nam · Bắc · Tự nhiên
}


def probe_duration(path: str) -> float:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        path,
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)


def trim_silence(audio: np.ndarray, sr: int, thresh: float = 0.008) -> np.ndarray:
    if len(audio) == 0:
        return audio
    idx = np.where(np.abs(audio) > thresh)[0]
    if len(idx) == 0:
        return audio
    pad = int(0.05 * sr)
    start = max(0, idx[0] - pad)
    end = min(len(audio), idx[-1] + pad)
    return audio[start:end]


def split_vi_chunks(text: str, max_chars: int = 180) -> list:
    cleaned = re.sub(r"\s+", " ", (text or "").strip())
    if not cleaned:
        return []
    if len(cleaned) <= max_chars:
        return [cleaned]
    parts = re.split(r"(?<=[.!?…;,])\s+", cleaned)
    out, buf = [], ""
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if buf and len(buf) + len(p) + 1 > max_chars:
            out.append(buf)
            buf = p
        else:
            buf = f"{buf} {p}".strip()
    if buf:
        out.append(buf)
    return out


def run_vieneu_batch(beats: list, out_dir: str, result_path: str, single_voice: str = None):
    from vieneu import Vieneu

    mode_label = f"single-narrator ({single_voice})" if single_voice else "multi-voice cast"
    print(f"[tts] Initializing offline VieNeu-TTS v3 Turbo ({mode_label})...", flush=True)
    tts = Vieneu()
    sr = int(getattr(tts, "sample_rate", 24000) or 24000)

    # Pre-cache preset voice embeddings once for maximum speed
    voice_cache = {}
    if single_voice:
        voice_cache[single_voice] = tts.get_preset_voice(single_voice)
        voice_cache["Ngọc Linh"] = voice_cache.get("Ngọc Linh") or tts.get_preset_voice("Ngọc Linh")
    else:
        for role, vname in VI_VIENEU_CAST.items():
            if vname not in voice_cache:
                try:
                    voice_cache[vname] = tts.get_preset_voice(vname)
                except Exception:
                    voice_cache[vname] = tts.get_preset_voice("Ngọc Linh")

    results = []
    total = len(beats)
    total_dur = 0.0
    for i, b in enumerate(beats):
        role = b.get("voiceRole", "narrator")
        vname = single_voice if single_voice else VI_VIENEU_CAST.get(role, "Ngọc Linh")
        vdata = voice_cache.get(vname, voice_cache["Ngọc Linh"])
        wav_path = os.path.join(out_dir, f"beat_{i:04d}.wav")

        chunks = split_vi_chunks(b.get("speechText", ""), 180)
        if not chunks:
            audio = np.zeros(int(sr * 0.35), dtype=np.float32)
        else:
            pieces = []
            for ch in chunks:
                try:
                    a = tts.infer(text=ch, voice=vdata)
                    a = np.asarray(a, dtype=np.float32)
                    if a.ndim > 1:
                        a = np.mean(a, axis=1)
                    a = trim_silence(a, sr)
                    if len(a) > 0:
                        pieces.append(a)
                except Exception as e:
                    print(f"[tts] Warn beat {i} chunk failed ({e}), retrying with Ngọc Linh...", flush=True)
                    a = tts.infer(text=ch, voice=voice_cache["Ngọc Linh"])
                    a = np.asarray(a, dtype=np.float32)
                    if a.ndim > 1:
                        a = np.mean(a, axis=1)
                    pieces.append(trim_silence(a, sr))
            if pieces:
                gap = np.zeros(int(sr * 0.12), dtype=np.float32)
                joined = []
                for pi, p_arr in enumerate(pieces):
                    joined.append(p_arr)
                    if pi < len(pieces) - 1:
                        joined.append(gap)
                audio = np.concatenate(joined)
            else:
                audio = np.zeros(int(sr * 0.35), dtype=np.float32)

        sf.write(wav_path, audio, sr, subtype="PCM_16")
        dur = float(len(audio) / sr)
        total_dur += dur
        results.append({
            "index": i,
            "audioPath": wav_path,
            "duration": round(dur, 4),
            "voiceUsed": vname,
        })
        if (i + 1) % 25 == 0 or (i + 1) == total:
            print(f"[tts][VieNeu] {i + 1}/{total} beats synthesized ({total_dur:.1f}s)...", flush=True)

    Path(result_path).write_text(json.dumps({"ok": True, "engine": "vieneu", "beats": results}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[tts][VieNeu] ALL {total} beats done! Total speech={total_dur:.1f}s", flush=True)


async def synth_edge_one(sem: asyncio.Semaphore, idx: int, text: str, preset: dict, out_mp3: str):
    import edge_tts

    clean = text.strip()
    if not clean:
        subprocess.run(
            ["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.35", "-q:a", "4", out_mp3],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True
        )
        return 0.35

    last_err = None
    for attempt in range(5):
        async with sem:
            try:
                comm = edge_tts.Communicate(
                    clean,
                    voice=preset["voice"],
                    rate=preset.get("rate", "+0%"),
                    pitch=preset.get("pitch", "+0Hz"),
                )
                await comm.save(out_mp3)
                if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 200:
                    return probe_duration(out_mp3)
            except Exception as e:
                last_err = e
        await asyncio.sleep(0.8 * (attempt + 1))

    raise RuntimeError(f"Failed TTS beat {idx}: {last_err}")


async def run_edge_batch(beats: list, out_dir: str, result_path: str, single_voice: str = None):
    sem = asyncio.Semaphore(6)
    tasks = []
    out_files = []
    for i, b in enumerate(beats):
        role = b.get("voiceRole", "narrator")
        if single_voice:
            preset = {"voice": single_voice, "rate": "+4%", "pitch": "+0Hz"}
        else:
            preset = dict(JA_EDGE_PRESETS.get(role, JA_EDGE_PRESETS["narrator"]))
            if b.get("voice"):
                preset["voice"] = b["voice"]
            if b.get("rate"):
                preset["rate"] = b["rate"]
            if b.get("pitch"):
                preset["pitch"] = b["pitch"]
        mp3_path = os.path.join(out_dir, f"beat_{i:04d}.mp3")
        out_files.append(mp3_path)
        tasks.append(synth_edge_one(sem, i, b["speechText"], preset, mp3_path))

    durations = []
    total = len(tasks)
    chunk_size = 30
    for start in range(0, total, chunk_size):
        chunk_durs = await asyncio.gather(*tasks[start:start + chunk_size])
        durations.extend(chunk_durs)
        done = min(start + chunk_size, total)
        print(f"[tts][Edge] {done}/{total} beats synthesized...", flush=True)

    results = []
    for i, (mp3_path, dur) in enumerate(zip(out_files, durations)):
        results.append({
            "index": i,
            "audioPath": mp3_path,
            "duration": round(dur, 4),
        })

    Path(result_path).write_text(json.dumps({"ok": True, "engine": "edge", "beats": results}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[tts][Edge] ALL {total} beats done! Total speech={sum(durations):.1f}s", flush=True)


def run_batch(manifest_path: str, out_dir: str, result_path: str):
    data = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    lang = data.get("lang", "ja")
    voice_mode = data.get("voiceMode", "single")  # Default: cohesive single first-person narrator!
    beats = data["beats"]
    os.makedirs(out_dir, exist_ok=True)

    if lang == "vi":
        sv = data.get("narratorVoice", "Ngọc Linh") if voice_mode == "single" else None
        run_vieneu_batch(beats, out_dir, result_path, single_voice=sv)
    else:
        sv = data.get("narratorVoice", "ja-JP-NanamiNeural") if voice_mode == "single" else None
        asyncio.run(run_edge_batch(beats, out_dir, result_path, single_voice=sv))


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: python tts_multi.py <beats.json> <out_audio_dir> <result.json>")
        sys.exit(1)
    run_batch(sys.argv[1], sys.argv[2], sys.argv[3])
