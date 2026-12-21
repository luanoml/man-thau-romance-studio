#!/usr/bin/env python3
"""
survival-studio · tts/audio_mix.py
Procedural Survival Foley SFX + Tense Ambient BGM + Sidechain Voice Ducking + -14 LUFS Mastering.
Zero external audio assets required; runs 100% locally with NumPy, SciPy, SoundFile & FFmpeg.
"""

import argparse
import json
import os
import subprocess
import tempfile
import numpy as np
import soundfile as sf
from scipy.signal import butter, filtfilt

SR = 48000


def lowpass(x: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    b, a = butter(order, min(0.99, cutoff / (SR / 2)), btype="low")
    return filtfilt(b, a, x).astype(np.float32)


def bandpass(x: np.ndarray, low: float, high: float, order: int = 3) -> np.ndarray:
    b, a = butter(order, [max(0.001, low / (SR / 2)), min(0.99, high / (SR / 2))], btype="band")
    return filtfilt(b, a, x).astype(np.float32)


def synth_sfx(kind: str, seed: int = 1) -> np.ndarray:
    rng = np.random.default_rng(seed)

    if kind == "day_boom":
        dur = 2.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        freq = 86.0 * np.exp(-t * 1.45) + 34.0
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sub = np.sin(phase) * np.exp(-t * 1.9) * 0.9
        hit = lowpass(rng.standard_normal(len(t)), 280) * np.exp(-t * 7.5) * 0.55
        shimmer = np.sin(2 * np.pi * 440 * t) * np.exp(-t * 2.8) * 0.08
        return (sub + hit + shimmer).astype(np.float32)

    if kind == "footsteps":
        dur = 2.6
        buf = np.zeros(int(SR * dur), dtype=np.float32)
        for i in range(4):
            pos = int((0.15 + i * 0.58) * SR)
            step_len = int(0.16 * SR)
            st = np.linspace(0, 0.16, step_len, endpoint=False)
            thud = np.sin(2 * np.pi * (95 - 45 * st / 0.16) * st) * np.exp(-st * 26)
            grit = bandpass(rng.standard_normal(step_len), 600, 2400) * np.exp(-st * 30) * 0.35
            step = (thud * 0.6 + grit) * 0.5
            end = min(len(buf), pos + step_len)
            buf[pos:end] += step[: end - pos]
        return buf

    if kind == "heartbeat":
        dur = 3.2
        buf = np.zeros(int(SR * dur), dtype=np.float32)
        for beat in range(3):
            for offset, amp in [(0.0, 0.85), (0.24, 0.55)]:
                pos = int((beat * 1.0 + offset) * SR)
                blen = int(0.18 * SR)
                bt = np.linspace(0, 0.18, blen, endpoint=False)
                pulse = np.sin(2 * np.pi * (58 * np.exp(-bt * 4.5)) * bt) * np.exp(-bt * 18) * amp
                end = min(len(buf), pos + blen)
                buf[pos:end] += pulse[: end - pos]
        return buf

    if kind == "radio_static":
        dur = 2.4
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        noise = bandpass(rng.standard_normal(len(t)), 700, 3600) * 0.25
        env = np.minimum(1.0, t / 0.2) * np.minimum(1.0, (dur - t) / 0.35)
        beep = np.sin(2 * np.pi * 1050 * t) * ((t > 0.25) & (t < 0.45)) * 0.18
        beep2 = np.sin(2 * np.pi * 1050 * t) * ((t > 0.55) & (t < 0.72)) * 0.14
        return ((noise + beep + beep2) * env).astype(np.float32)

    if kind == "door_creak":
        dur = 1.3
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = 220 + 90 * np.sin(2 * np.pi * 2.5 * t) + 120 * t
        squeak = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 19 * t))
        env = np.sin(np.pi * t / dur)
        return (bandpass(squeak, 280, 1400) * env * 0.28).astype(np.float32)

    if kind == "zombie_groan":
        dur = 1.8
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f = 105 - 28 * (t / dur) + 8 * np.sin(2 * np.pi * 5 * t)
        raw = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR))
        grit = bandpass(rng.standard_normal(len(t)), 250, 900) * 0.35
        env = np.sin(np.pi * t / dur) ** 0.7
        return (bandpass(raw + grit, 120, 620) * env * 0.42).astype(np.float32)

    if kind == "alarm":
        dur = 2.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        gate = ((t % 0.65) < 0.28).astype(np.float32)
        tone = np.sin(2 * np.pi * 780 * t) * 0.18 + np.sin(2 * np.pi * 1560 * t) * 0.06
        env = np.minimum(1.0, (dur - t) / 0.35)
        return (lowpass(tone * gate, 1400) * env).astype(np.float32)

    if kind == "engine_rumble":
        dur = 3.5
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        hum = np.sin(2 * np.pi * 56 * t) * 0.3 + np.sin(2 * np.pi * 112 * t) * 0.18
        road = lowpass(rng.standard_normal(len(t)), 260) * 0.25
        env = np.minimum(1.0, t / 0.4) * np.minimum(1.0, (dur - t) / 0.5)
        return ((hum + road) * env * 0.55).astype(np.float32)

    if kind == "rain_soft":
        dur = 4.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        noise = bandpass(rng.standard_normal(len(t)), 450, 3200) * 0.14
        env = np.minimum(1.0, t / 0.6) * np.minimum(1.0, (dur - t) / 0.8)
        return (noise * env).astype(np.float32)

    if kind == "heart_chime":
        dur = 2.6
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        chime = (
            np.sin(2 * np.pi * 523.25 * t) * np.exp(-t * 1.9) * 0.35
            + np.sin(2 * np.pi * 659.25 * t) * np.exp(-np.maximum(0, t - 0.14) * 2.0) * (t >= 0.14) * 0.28
            + np.sin(2 * np.pi * 783.99 * t) * np.exp(-np.maximum(0, t - 0.28) * 1.7) * (t >= 0.28) * 0.25
        )
        return chime.astype(np.float32)

    if kind == "page_turn":
        dur = 0.55
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        noise = bandpass(rng.standard_normal(len(t)), 900, 4200) * 0.18
        env = np.sin(np.pi * t / dur) ** 1.6
        return (noise * env).astype(np.float32)

    # Default: crisp cinematic whoosh
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    noise = bandpass(rng.standard_normal(len(t)), 220, 1800)
    env = np.sin(np.pi * t / dur) ** 1.4
    return (noise * env * 0.35).astype(np.float32)


def generate_romance_bgm(duration: float) -> np.ndarray:
    """Gentle emotional piano arpeggio + warm string pad (Am -> F -> C -> G) synthesized cleanly in NumPy."""
    n = max(SR, int(duration * SR))
    t = np.linspace(0, duration, n, endpoint=False)

    # 16-second loop: 4 bars of 4 seconds each (Am, F, C, G)
    chords = [
        (220.00, 261.63, 329.63, 440.00),  # A minor
        (174.61, 220.00, 261.63, 349.23),  # F major
        (130.81, 196.00, 261.63, 329.63),  # C major
        (196.00, 246.94, 293.66, 392.00),  # G major
    ]

    # Build a single seamless 16-second stereo loop first (fast & low memory even for 30-min videos!)
    loop_sec = 16.0
    loop_n = int(loop_sec * SR)
    lt = np.linspace(0, loop_sec, loop_n, endpoint=False)
    mono = np.zeros(loop_n, dtype=np.float32)

    for bi, notes in enumerate(chords):
        bar_start = bi * 4.0
        bar_mask = (lt >= bar_start) & (lt < bar_start + 4.0)
        bt = lt[bar_mask] - bar_start

        # Warm mellow string pad across bar
        pad_env = np.sin(np.pi * bt / 4.0) ** 0.65
        pad = (
            np.sin(2 * np.pi * (notes[0] * 0.5) * bt) * 0.24
            + np.sin(2 * np.pi * notes[1] * bt) * 0.14
            + np.sin(2 * np.pi * notes[2] * bt) * 0.11
        ) * pad_env

        # Soft electric-piano style arpeggio notes every 0.8s
        arp = np.zeros_like(bt)
        pattern = [notes[0], notes[1], notes[2], notes[3], notes[2]]
        for ni, freq in enumerate(pattern):
            ns = ni * 0.8
            m = bt >= ns
            dt = bt[m] - ns
            note_env = np.exp(-dt * 2.2) * (1.0 - np.exp(-dt * 65.0))
            tone = (
                np.sin(2 * np.pi * freq * dt) * 0.28
                + np.sin(2 * np.pi * freq * 2.0 * dt) * 0.08 * np.exp(-dt * 4.5)
            ) * note_env
            arp[m] += tone

        mono[bar_mask] += (pad * 0.55 + arp * 0.65).astype(np.float32)

    mono = lowpass(mono, 2400) * 0.34
    shift = int(0.018 * SR)
    loop_stereo = np.stack([mono, np.roll(mono, shift) * 0.96], axis=1)

    reps = int(np.ceil(n / loop_n))
    stereo = np.tile(loop_stereo, (reps, 1))[:n].astype(np.float32)

    fade_in = min(n, int(1.6 * SR))
    fade_out = min(n, int(2.4 * SR))
    stereo[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    stereo[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
    return stereo


def generate_ancient_bgm(duration: float) -> np.ndarray:
    """Traditional East-Asian pentatonic Guzheng (Ngũ cung D-E-G-A-B) + soft flute pad BGM."""
    n = max(SR, int(duration * SR))
    loop_sec = 16.0
    loop_n = int(loop_sec * SR)
    lt = np.linspace(0, loop_sec, loop_n, endpoint=False)
    mono = np.zeros(loop_n, dtype=np.float32)

    # D major pentatonic: D4=293.66, E4=329.63, F#4=369.99, A4=440.0, B4=493.88, D5=587.33
    bars = [
        (146.83, [293.66, 369.99, 440.00, 587.33, 440.00]),  # D
        (123.47, [246.94, 293.66, 369.99, 493.88, 369.99]),  # Bm
        (196.00, [293.66, 329.63, 392.00, 493.88, 392.00]),  # G
        (220.00, [220.00, 293.66, 329.63, 440.00, 329.63]),  # A
    ]
    for bi, (bass, melody) in enumerate(bars):
        b0 = bi * 4.0
        mask = (lt >= b0) & (lt < b0 + 4.0)
        bt = lt[mask] - b0
        flute = (np.sin(2 * np.pi * bass * bt) * 0.18 + np.sin(2 * np.pi * (bass * 2) * bt) * 0.12) * (np.sin(np.pi * bt / 4.0) ** 0.7)
        pluck = np.zeros_like(bt)
        for ni, freq in enumerate(melody):
            ns = ni * 0.78
            m = bt >= ns
            dt = bt[m] - ns
            env = np.exp(-dt * 3.1) * (1.0 - np.exp(-dt * 120.0))
            tone = (
                np.sin(2 * np.pi * freq * dt) * 0.28
                + np.sin(2 * np.pi * freq * 2.0 * dt) * 0.11 * np.exp(-dt * 5.0)
                + np.sin(2 * np.pi * freq * 3.0 * dt) * 0.04 * np.exp(-dt * 9.0)
            ) * env
            pluck[m] += tone
        mono[mask] += (flute * 0.55 + pluck * 0.68).astype(np.float32)

    mono = lowpass(mono, 2800) * 0.34
    shift = int(0.02 * SR)
    loop_stereo = np.stack([mono, np.roll(mono, shift) * 0.96], axis=1)
    reps = int(np.ceil(n / loop_n))
    stereo = np.tile(loop_stereo, (reps, 1))[:n].astype(np.float32)
    fade_in = min(n, int(1.6 * SR))
    fade_out = min(n, int(2.4 * SR))
    stereo[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    stereo[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
    return stereo


def generate_survival_bgm(duration: float, mood: str = "tense") -> np.ndarray:
    if mood == "romance":
        return generate_romance_bgm(duration)
    if mood == "ancient":
        return generate_ancient_bgm(duration)
    n = max(SR, int(duration * SR))
    t = np.linspace(0, duration, n, endpoint=False)
    rng = np.random.default_rng(42)

    # Dark brooding D-minor survival drone (D2=73.42, A2=110, F3=174.61)
    d2 = np.sin(2 * np.pi * 73.42 * t + 0.4 * np.sin(2 * np.pi * 0.11 * t)) * 0.35
    a2 = np.sin(2 * np.pi * 110.0 * t + 0.3 * np.sin(2 * np.pi * 0.07 * t)) * 0.22
    f3 = np.sin(2 * np.pi * 174.61 * t) * (0.08 + 0.05 * np.sin(2 * np.pi * 0.16 * t))

    # Tense low pulse every 0.75s (80 BPM suspense)
    beat_phase = (t % 0.75) / 0.75
    pulse = np.sin(2 * np.pi * 55.0 * t) * np.exp(-beat_phase * 9.0) * (0.28 if mood == "tense" else 0.14)

    # Subtle dark wind/air ambience
    air = bandpass(rng.standard_normal(n), 180, 680) * 0.09

    mono = lowpass(d2 + a2 + f3 + pulse + air, 1100) * 0.26

    # Gentle stereo width
    shift = int(0.014 * SR)
    left = mono
    right = np.roll(mono, shift) * 0.96
    stereo = np.stack([left, right], axis=1)

    # Fade in & out
    fade_in = min(n, int(1.2 * SR))
    fade_out = min(n, int(1.6 * SR))
    stereo[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    stereo[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
    return stereo.astype(np.float32)


def mix_audio(duration: float, voice_wav: str, events: list, out_wav: str, bgm_level: float = 0.22, mood: str = "tense"):
    n = max(SR, int(duration * SR))
    bgm = generate_survival_bgm(duration, mood=mood) * (bgm_level / 0.22)
    mix = bgm.copy()

    # Overlay Foley SFX events
    sfx_track = np.zeros((n, 2), dtype=np.float32)
    for idx, ev in enumerate(events or []):
        ev_t = float(ev.get("t", 0.0))
        kind = ev.get("sfx", "whoosh")
        gain = float(ev.get("gain", 0.75))
        sample = synth_sfx(kind, seed=100 + idx) * gain
        pos = int(max(0, ev_t) * SR)
        end = min(n, pos + len(sample))
        if end > pos:
            sfx_track[pos:end, 0] += sample[: end - pos]
            sfx_track[pos:end, 1] += sample[: end - pos]

    # Voice track + smooth sidechain ducking on BGM
    voice_stereo = np.zeros((n, 2), dtype=np.float32)
    if voice_wav and os.path.exists(voice_wav):
        vdata, vsr = sf.read(voice_wav, dtype="float32")
        if vdata.ndim > 1:
            vdata = np.mean(vdata, axis=1)
        if vsr != SR:
            from scipy.signal import resample_poly
            from math import gcd
            g = gcd(vsr, SR)
            vdata = resample_poly(vdata, SR // g, vsr // g).astype(np.float32)
        vlen = min(n, len(vdata))
        voice_stereo[:vlen, 0] = vdata[:vlen]
        voice_stereo[:vlen, 1] = vdata[:vlen]

        # Compute voice envelope for smooth BGM ducking (-8 dB when speaking)
        env = lowpass(np.abs(voice_stereo[:, 0]), 5.0, order=2)
        env = np.clip(env * 14.0, 0.0, 1.0)
        duck = 1.0 - 0.62 * env
        mix *= duck[:, None]

    mix = mix + sfx_track * 0.55 + voice_stereo * 1.05
    peak = float(np.max(np.abs(mix)))
    if peak > 0.92:
        mix = mix * (0.92 / peak)

    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        raw_path = tf.name
    try:
        sf.write(raw_path, mix, SR, subtype="PCM_16")
        # Master to YouTube -14 LUFS using FFmpeg loudnorm
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                raw_path,
                "-af",
                "loudnorm=I=-14:TP=-1.5:LRA=9",
                "-ar",
                str(SR),
                "-ac",
                "2",
                out_wav,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    finally:
        if os.path.exists(raw_path):
            os.unlink(raw_path)


def main():
    parser = argparse.ArgumentParser(description="Survival Studio Audio Mixer")
    parser.add_argument("--duration", type=float, required=True)
    parser.add_argument("--voice", default="")
    parser.add_argument("--events-json", default="")
    parser.add_argument("--bgm-level", type=float, default=0.22)
    parser.add_argument("--mood", default="tense", choices=["tense", "romance", "ancient"])
    parser.add_argument("--out", required=True)
    args = parser.parse_args()

    events = []
    if args.events_json and os.path.exists(args.events_json):
        with open(args.events_json, "r", encoding="utf-8") as f:
            events = json.load(f)

    mix_audio(args.duration, args.voice, events, args.out, bgm_level=args.bgm_level, mood=args.mood)
    print(json.dumps({"ok": True, "out": os.path.abspath(args.out), "duration": args.duration}))


if __name__ == "__main__":
    main()
