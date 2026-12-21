#!/usr/bin/env python3
"""
survival-studio · tts/vieneu_tts.py
Scene-by-Scene Vietnamese Neural TTS & Timeline Aligner.
Primary engine: VieNeu-TTS (free open-source local Vietnamese neural TTS + zero-shot voice cloning).
Optional fallback engine: edge-tts (vi-VN-NamMinhNeural / vi-VN-HoaiMyNeural).
"""

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
import numpy as np
import soundfile as sf


SR = 48000


def ensure_dir(path: str):
    d = os.path.dirname(os.path.abspath(path))
    if d:
        os.makedirs(d, exist_ok=True)


def format_srt_time(sec: float) -> str:
    ms_total = max(0, int(round(sec * 1000)))
    hrs = ms_total // 3600000
    rem = ms_total % 3600000
    mins = rem // 60000
    rem %= 60000
    secs = rem // 1000
    ms = rem % 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def write_srt(cues: list, srt_path: str):
    ensure_dir(srt_path)
    lines = []
    for idx, c in enumerate(cues, 1):
        lines.append(str(idx))
        lines.append(f"{format_srt_time(c['start'])} --> {format_srt_time(c['end'])}")
        lines.append(c["text"])
        lines.append("")
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def resample_audio(audio: np.ndarray, orig_sr: int, target_sr: int = SR) -> np.ndarray:
    audio = np.asarray(audio, dtype=np.float32)
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1)
    if orig_sr == target_sr or len(audio) == 0:
        return audio
    from scipy.signal import resample_poly
    from math import gcd
    g = gcd(orig_sr, target_sr)
    return resample_poly(audio, target_sr // g, orig_sr // g).astype(np.float32)


def trim_silence(audio: np.ndarray, sr: int = SR, thresh: float = 0.008) -> np.ndarray:
    if len(audio) == 0:
        return audio
    idx = np.where(np.abs(audio) > thresh)[0]
    if len(idx) == 0:
        return audio
    pad = int(0.06 * sr)
    start = max(0, idx[0] - pad)
    end = min(len(audio), idx[-1] + pad)
    return audio[start:end]


EDGE_VOICE_CATALOG = [
    # Tiếng Việt
    {"id": "vi-VN-NamMinhNeural", "lang": "vi", "label": "🇻🇳 Nam Minh (Tiếng Việt · Nam Bắc)"},
    {"id": "vi-VN-HoaiMyNeural", "lang": "vi", "label": "🇻🇳 Hoài My (Tiếng Việt · Nữ Bắc)"},
    # Tiếng Anh Mỹ (Natural US English Storytelling)
    {"id": "en-US-AndrewMultilingualNeural", "lang": "en-US", "label": "🇺🇸 Andrew HD (US English · Nam kể chuyện tự nhiên)"},
    {"id": "en-US-BrianMultilingualNeural", "lang": "en-US", "label": "🇺🇸 Brian HD (US English · Nam trầm · Tài liệu)"},
    {"id": "en-US-ChristopherNeural", "lang": "en-US", "label": "🇺🇸 Christopher (US English · Nam kịch tính)"},
    {"id": "en-US-GuyNeural", "lang": "en-US", "label": "🇺🇸 Guy (US English · Nam phóng sự)"},
    {"id": "en-US-AvaMultilingualNeural", "lang": "en-US", "label": "🇺🇸 Ava HD (US English · Nữ tự nhiên)"},
    {"id": "en-US-EmmaMultilingualNeural", "lang": "en-US", "label": "🇺🇸 Emma HD (US English · Nữ kể chuyện)"},
    {"id": "en-US-AriaNeural", "lang": "en-US", "label": "🇺🇸 Aria (US English · Nữ cảm xúc)"},
    # Tiếng Nhật (Natural Japanese)
    {"id": "ja-JP-KeitaNeural", "lang": "ja-JP", "label": "🇯🇵 Keita (Tiếng Nhật · Nam tự nhiên)"},
    {"id": "ja-JP-NanamiNeural", "lang": "ja-JP", "label": "🇯🇵 Nanami (Tiếng Nhật · Nữ kể chuyện tự nhiên)"},
    {"id": "en-US-AndrewMultilingualNeural::ja", "lang": "ja-JP", "label": "🇯🇵 Andrew Multilingual (Tiếng Nhật · Nam trầm ấm)"},
    {"id": "en-US-BrianMultilingualNeural::ja", "lang": "ja-JP", "label": "🇯🇵 Brian Multilingual (Tiếng Nhật · Nam tài liệu)"},
    {"id": "en-US-AvaMultilingualNeural::ja", "lang": "ja-JP", "label": "🇯🇵 Ava Multilingual (Tiếng Nhật · Nữ mềm mại)"},
]


def is_edge_voice(voice_id: str) -> bool:
    if not voice_id:
        return False
    base = voice_id.split("::")[0]
    return base.startswith(("vi-VN-", "en-US-", "ja-JP-"))


def clean_edge_voice_id(voice_id: str) -> str:
    if not voice_id:
        return "vi-VN-NamMinhNeural"
    return voice_id.split("::")[0]


def split_sentences(text: str, max_chars: int = 190) -> list:
    cleaned = re.sub(r"\s+", " ", (text or "").strip())
    if not cleaned:
        return []
    parts = re.split(r"(?<=[.!?…;。！？])\s*", cleaned)
    chunks = []
    buf = ""
    for p in parts:
        p = p.strip()
        if not p:
            continue
        sep = "" if re.search(r"[\u3040-\u30ff\u4e00-\u9fff]", p) else " "
        if len(buf) + len(p) + len(sep) <= max_chars:
            buf = f"{buf}{sep}{p}".strip() if buf else p
        else:
            if buf:
                chunks.append(buf)
            if len(p) > max_chars:
                sub_parts = re.split(r"(?<=[,、])\s*", p)
                sub_buf = ""
                for sp in sub_parts:
                    sp = sp.strip()
                    if not sp:
                        continue
                    if len(sub_buf) + len(sp) + len(sep) <= max_chars:
                        sub_buf = f"{sub_buf}{sep}{sp}".strip() if sub_buf else sp
                    else:
                        if sub_buf:
                            chunks.append(sub_buf)
                        sub_buf = sp
                if sub_buf:
                    chunks.append(sub_buf)
                buf = ""
            else:
                buf = p
    if buf:
        chunks.append(buf)
    return chunks


class VieNeuBackend:
    def __init__(self):
        from vieneu import Vieneu
        self.tts = Vieneu()
        self.sr = getattr(self.tts, "sample_rate", 24000)
        self._voices_cache = None

    def list_voices(self):
        if self._voices_cache is None:
            raw = self.tts.list_preset_voices()
            out = []
            for item in raw:
                if isinstance(item, (list, tuple)) and len(item) >= 2:
                    out.append({"label": str(item[0]), "id": str(item[1])})
                else:
                    out.append({"label": str(item), "id": str(item)})
            self._voices_cache = out
        return self._voices_cache

    def synth_chunk(self, text: str, voice_id: str = None, ref_audio: str = None, ref_text: str = None) -> np.ndarray:
        kwargs = {"text": text}
        if ref_audio and os.path.exists(ref_audio):
            kwargs["ref_audio"] = ref_audio
            if ref_text:
                kwargs["ref_text"] = ref_text
        elif voice_id:
            try:
                vdata = self.tts.get_preset_voice(voice_id)
                kwargs["voice"] = vdata
            except Exception:
                # Try matching by substring in preset list
                voices = self.list_voices()
                matched = next((v["id"] for v in voices if voice_id.lower() in v["id"].lower() or voice_id.lower() in v["label"].lower()), None)
                if matched:
                    kwargs["voice"] = self.tts.get_preset_voice(matched)

        # Call infer (some versions use reference_audio instead of ref_audio)
        try:
            audio = self.tts.infer(**kwargs)
        except TypeError:
            if "ref_audio" in kwargs:
                kwargs["reference_audio"] = kwargs.pop("ref_audio")
                kwargs.pop("ref_text", None)
            audio = self.tts.infer(**kwargs)

        # Detect sample rate dynamically (VieNeu v3 Turbo outputs 24kHz or 48kHz depending on codec)
        # Check tts.sample_rate if available
        sr = int(getattr(self.tts, "sample_rate", 24000) or 24000)
        arr = resample_audio(audio, sr, SR)
        return trim_silence(arr, SR)


def synth_edge_chunk(text: str, voice: str = "vi-VN-NamMinhNeural", rate: str = None) -> np.ndarray:
    import edge_tts

    real_voice = clean_edge_voice_id(voice)
    if rate is None:
        rate = "+3%" if real_voice.startswith("vi-VN-") else "+0%"

    async def _run(mp3_path: str):
        comm = edge_tts.Communicate(text, voice=real_voice, rate=rate)
        await comm.save(mp3_path)

    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
        mp3_path = tf.name
    wav_path = mp3_path + ".wav"
    try:
        asyncio.run(_run(mp3_path))
        subprocess.run(
            ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", wav_path],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        data, sr = sf.read(wav_path, dtype="float32")
        return trim_silence(resample_audio(data, sr, SR), SR)
    finally:
        for p in (mp3_path, wav_path):
            if os.path.exists(p):
                try:
                    os.unlink(p)
                except OSError:
                    pass


def synthesize_project(project: dict, out_wav: str, out_timeline: str, out_srt: str = None, engine: str = "vieneu", default_voice: str = None, ref_audio: str = None):
    scenes = project.get("scenes", [])
    tts_cfg = project.get("tts", {})
    engine = engine or tts_cfg.get("engine", "vieneu")
    default_voice = default_voice or tts_cfg.get("voice", "")
    ref_audio = ref_audio or tts_cfg.get("refAudio", "")
    ref_text = tts_cfg.get("refText", "")

    backend = None
    active_engine = engine
    if engine == "vieneu" and not is_edge_voice(default_voice):
        try:
            backend = VieNeuBackend()
        except Exception as exc:
            print(f"[TTS] VieNeu init failed ({exc}), falling back to edge-tts", file=sys.stderr)
            active_engine = "edge"
    elif is_edge_voice(default_voice):
        active_engine = "edge"

    full_audio = []
    timeline_scenes = []
    srt_cues = []
    cursor = 0.0

    for idx, sc in enumerate(scenes):
        text = (sc.get("narration") or "").strip()
        sc_voice = sc.get("voice") or default_voice
        sc_ref = sc.get("refAudio") or ref_audio
        min_dur = float(sc.get("minDuration") or 2.8)
        lead_pad = 0.28
        tail_pad = float(sc.get("pauseAfter") if sc.get("pauseAfter") is not None else 0.45)

        if text:
            chunks = split_sentences(text)
            scene_audio_parts = [np.zeros(int(lead_pad * SR), dtype=np.float32)]
            chunk_cursor = cursor + lead_pad

            use_edge_here = is_edge_voice(sc_voice) or active_engine != "vieneu" or backend is None
            for ci, ch in enumerate(chunks):
                if not use_edge_here:
                    wav_arr = backend.synth_chunk(ch, voice_id=sc_voice or None, ref_audio=sc_ref or None, ref_text=ref_text or None)
                else:
                    edge_v = sc_voice if is_edge_voice(sc_voice) else "vi-VN-NamMinhNeural"
                    wav_arr = synth_edge_chunk(ch, voice=edge_v)

                dur_ch = len(wav_arr) / SR
                srt_cues.append({
                    "start": round(chunk_cursor, 3),
                    "end": round(chunk_cursor + max(0.3, dur_ch), 3),
                    "text": ch,
                })
                scene_audio_parts.append(wav_arr)
                chunk_cursor += dur_ch
                if ci < len(chunks) - 1:
                    gap = 0.18
                    scene_audio_parts.append(np.zeros(int(gap * SR), dtype=np.float32))
                    chunk_cursor += gap

            scene_audio_parts.append(np.zeros(int(tail_pad * SR), dtype=np.float32))
            scene_wav = np.concatenate(scene_audio_parts)
            sc_dur = len(scene_wav) / SR
            if sc_dur < min_dur:
                extra = np.zeros(int((min_dur - sc_dur) * SR), dtype=np.float32)
                scene_wav = np.concatenate([scene_wav, extra])
                sc_dur = len(scene_wav) / SR
        else:
            sc_dur = float(sc.get("duration") or 3.5)
            scene_wav = np.zeros(int(sc_dur * SR), dtype=np.float32)

        full_audio.append(scene_wav)
        timeline_scenes.append({
            "index": idx,
            "start": round(cursor, 3),
            "end": round(cursor + sc_dur, 3),
            "duration": round(sc_dur, 3),
        })
        cursor += sc_dur

    combined = np.concatenate(full_audio) if full_audio else np.zeros(SR, dtype=np.float32)
    # Peak normalize voice to -1.5 dBFS cleanly
    peak = float(np.max(np.abs(combined))) if len(combined) else 0.0
    if peak > 1e-4:
        combined = combined * (0.84 / peak)

    ensure_dir(out_wav)
    sf.write(out_wav, combined, SR, subtype="PCM_16")

    if out_srt:
        write_srt(srt_cues, out_srt)

    result = {
        "engine": active_engine,
        "sampleRate": SR,
        "totalDuration": round(cursor, 3),
        "scenes": timeline_scenes,
        "outWav": os.path.abspath(out_wav),
        "outSrt": os.path.abspath(out_srt) if out_srt else None,
    }
    if out_timeline:
        ensure_dir(out_timeline)
        with open(out_timeline, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)

    return result


def main():
    # Prevent Windows cp1252/charmap crashes when printing Vietnamese or emoji
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="Survival Studio VieNeu-TTS Synthesizer")
    parser.add_argument("--list-voices", action="store_true", help="Print available VieNeu preset voices as JSON")
    parser.add_argument("--project", help="Path to story project JSON")
    parser.add_argument("--text", help="Single text preview synthesis")
    parser.add_argument("--engine", default="vieneu", choices=["vieneu", "edge"])
    parser.add_argument("--voice", default="")
    parser.add_argument("--ref-audio", default="")
    parser.add_argument("--out-wav", help="Output WAV path")
    parser.add_argument("--out-timeline", help="Output synced timeline JSON path")
    parser.add_argument("--out-srt", help="Output SRT captions path")
    args = parser.parse_args()

    if args.list_voices:
        voices = []
        vieneu_ok = False
        error_msg = None
        try:
            b = VieNeuBackend()
            voices = b.list_voices()
            vieneu_ok = True
        except Exception as exc:
            error_msg = str(exc)
        payload = {
            "vieneuAvailable": vieneu_ok,
            "error": error_msg,
            "vieneuVoices": voices,
            "edgeVoices": EDGE_VOICE_CATALOG,
        }
        print(json.dumps(payload, ensure_ascii=True))
        return

    if args.text:
        if not args.out_wav:
            raise SystemExit("--out-wav is required with --text")
        ensure_dir(args.out_wav)
        if args.engine == "vieneu" and not is_edge_voice(args.voice):
            b = VieNeuBackend()
            arr = b.synth_chunk(args.text, voice_id=args.voice or None, ref_audio=args.ref_audio or None)
        else:
            arr = synth_edge_chunk(args.text, voice=args.voice or "vi-VN-NamMinhNeural")
        sf.write(args.out_wav, arr, SR, subtype="PCM_16")
        print(json.dumps({"ok": True, "duration": round(len(arr) / SR, 3), "outWav": os.path.abspath(args.out_wav)}))
        return

    if args.project:
        with open(args.project, "r", encoding="utf-8") as f:
            project = json.load(f)
        res = synthesize_project(
            project,
            out_wav=args.out_wav,
            out_timeline=args.out_timeline,
            out_srt=args.out_srt,
            engine=args.engine,
            default_voice=args.voice or None,
            ref_audio=args.ref_audio or None,
        )
        print(json.dumps(res, ensure_ascii=True))
        return

    parser.print_help()


if __name__ == "__main__":
    main()
