"""
Local Anime Manga CG Generator (Tier 4 Fallback for Manga Studio v2)
Tuned specifically for NVIDIA RTX 3050 6GB VRAM on Windows:
  - 8-bit quantized UNet via optimum-quanto (shrinks SDXL UNet 5.1GB -> ~2.6GB so 100% fits in 6GB VRAM!)
  - enable_model_cpu_offload() offloads Text Encoders & VAE automatically while UNet runs full speed on Tensor Cores
  - VAE slicing + tiling + fp16
  - Model: Animagine XL 4.0 Opt (D:\\AI-Manga-Local\\models\\animagine-xl-4.0-opt.safetensors)

Usage:
  1) Single test image:
     python local_anime_gen.py --prompt "..." --out test.png [--seed 42] [--steps 22]
  2) Batch episode generation (from JSON list of {id, outPath, prompt, negativePrompt?, seed?}):
     python local_anime_gen.py --batch jobs.json [--steps 22] [--width 1024] [--height 576]
"""
import argparse
import json
import os
import time
from pathlib import Path

os.environ.setdefault("HF_HOME", r"D:\AI-Manga-Local\hf_cache")
os.environ.setdefault("HUGGINGFACE_HUB_CACHE", r"D:\AI-Manga-Local\hf_cache\hub")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import torch
from diffusers import EulerAncestralDiscreteScheduler, StableDiffusionXLPipeline

DEFAULT_MODEL = r"D:\AI-Manga-Local\models\animagine-xl-4.0-opt.safetensors"

# Compact Animagine XL 4.0 quality prefix placed at FRONT so CLIP 77-token cap never cuts it off!
STYLE_PREFIX = "masterpiece, high score, newest, anime light novel illustration, thin lineart, soft pastel shading, warm rim light, bokeh,"
DEFAULT_NEGATIVE = (
    "lowres, bad anatomy, bad hands, text, speech bubble, watermark, signature, logo, "
    "missing fingers, extra digit, worst quality, low quality, jpeg artifacts, ugly, deformed, "
    "blurry, 3d, photorealistic, monochrome, nsfw, nude"
)


def load_pipeline(model_path: str):
    t0 = time.time()
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Checkpoint not found: {model_path}")
    dev_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
    print(f"[LocalSDXL] Loading {os.path.basename(model_path)} on {dev_name}...", flush=True)
    pipe = StableDiffusionXLPipeline.from_single_file(
        model_path,
        torch_dtype=torch.float16,
        use_safetensors=True,
    )
    pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config)

    if torch.cuda.is_available():
        # Quantize UNet weights to int8 (~2.6 GB VRAM instead of 5.1 GB) so RTX 3050 6GB runs at full GPU speed!
        try:
            from optimum.quanto import freeze, qint8, quantize
            print("[LocalSDXL] Quantizing UNet to int8 for 6GB VRAM speed...", flush=True)
            quantize(pipe.unet, weights=qint8)
            freeze(pipe.unet)
        except Exception as exc:
            print(f"[LocalSDXL] Warning: int8 quant unavailable ({exc}), continuing with fp16...", flush=True)

        pipe.enable_model_cpu_offload()
        if hasattr(pipe, "vae") and pipe.vae is not None:
            if hasattr(pipe.vae, "enable_slicing"):
                pipe.vae.enable_slicing()
            if hasattr(pipe.vae, "enable_tiling"):
                pipe.vae.enable_tiling()
    else:
        pipe.to("cpu")

    print(f"[LocalSDXL] Pipeline ready in {time.time() - t0:.1f}s", flush=True)
    return pipe


def normalize_prompt(raw_prompt: str, add_style: bool = True) -> str:
    p = (raw_prompt or "").strip()
    if not add_style:
        return p
    if "masterpiece" in p.lower() and "high score" in p.lower():
        return p
    return f"{STYLE_PREFIX} {p}"


def generate_one(pipe, prompt: str, negative: str, out_path: str, width: int, height: int, steps: int, cfg: float, seed: int):
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    if torch.cuda.is_available():
        torch.cuda.reset_peak_memory_stats()
    t0 = time.time()
    gen = torch.Generator(device="cpu").manual_seed(int(seed))
    img = pipe(
        prompt=prompt,
        negative_prompt=negative,
        width=width,
        height=height,
        num_inference_steps=steps,
        guidance_scale=cfg,
        generator=gen,
    ).images[0]
    img.save(out_path, format="PNG")
    if torch.cuda.is_available():
        peak_gb = torch.cuda.max_memory_allocated() / (1024 ** 3)
        torch.cuda.empty_cache()
    else:
        peak_gb = 0.0
    dt = time.time() - t0
    print(f"[LocalSDXL] Saved {out_path} ({width}x{height}, seed={seed}, {dt:.1f}s, peakVRAM={peak_gb:.2f}GB)", flush=True)
    return dt


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--prompt", default="")
    ap.add_argument("--negative", default=DEFAULT_NEGATIVE)
    ap.add_argument("--out", default="")
    ap.add_argument("--batch", default="", help="Path to JSON file with array of jobs")
    ap.add_argument("--width", type=int, default=1024)
    ap.add_argument("--height", type=int, default=576)
    ap.add_argument("--steps", type=int, default=22)
    ap.add_argument("--cfg", type=float, default=5.5)
    ap.add_argument("--seed", type=int, default=20260401)
    ap.add_argument("--no-style-prefix", action="store_true")
    args = ap.parse_args()

    if not args.batch and (not args.prompt or not args.out):
        ap.error("Provide either --batch <jobs.json> OR (--prompt and --out)")

    pipe = load_pipeline(args.model)

    if args.batch:
        jobs = json.loads(Path(args.batch).read_text(encoding="utf-8"))
        results = []
        for idx, job in enumerate(jobs):
            out_p = job["outPath"]
            if job.get("skipIfExists", True) and os.path.exists(out_p) and os.path.getsize(out_p) > 20_000:
                print(f"[LocalSDXL] [{idx+1}/{len(jobs)}] Skipping existing: {out_p}", flush=True)
                results.append({"id": job.get("id", idx), "outPath": out_p, "skipped": True})
                continue
            p = normalize_prompt(job["prompt"], not args.no_style_prefix)
            neg = job.get("negativePrompt", args.negative)
            seed = int(job.get("seed", args.seed + idx * 17))
            w = int(job.get("width", args.width))
            h = int(job.get("height", args.height))
            dt = generate_one(pipe, p, neg, out_p, w, h, args.steps, args.cfg, seed)
            results.append({"id": job.get("id", idx), "outPath": out_p, "seconds": round(dt, 2), "seed": seed})
        print(json.dumps({"ok": True, "count": len(results), "results": results}, ensure_ascii=False))
    else:
        p = normalize_prompt(args.prompt, not args.no_style_prefix)
        dt = generate_one(pipe, p, args.negative, args.out, args.width, args.height, args.steps, args.cfg, args.seed)
        print(json.dumps({"ok": True, "outPath": args.out, "seconds": round(dt, 2), "seed": args.seed}, ensure_ascii=False))


if __name__ == "__main__":
    main()
