"""Linux CPU comparison. Python 3.12+, Pillow 12.1.1, DejaVu Sans.
Append --stress for the separate six-slip challenge.
Run python3 ocr.py /path/to/llama-server /path/to/LightOCR-WeightSpace > results.json
"""
import base64
import io
import json
import math
import statistics
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import Request, build_opener, ProxyHandler
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MODELS = [
    ("Original", "LightOnOCR-3-0.8B.Q8_0.gguf", "LightOnOCR-3-0.8B.mmproj-f16.gguf"),
    ("First pass", "lightonocr-0.8b-q3_k_m.gguf", "mmproj-q4.gguf"),
    ("Compact", "lightonocr-compact-q3.gguf", "mmproj-q4.gguf"),
]
LOCAL = "http://127.0.0.1:49817"
client = build_opener(ProxyHandler({}))


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row = row, [i]
        for j, y in enumerate(b, 1):
            row.append(min(prev[j] + 1, row[-1] + 1, prev[j-1] + (x != y)))
    return row[-1]


def errors(ref, text):
    return distance(ref, text), distance(ref.split(), text.split())


def sample(i):
    # Distinct synthetic documents, 12 normal, 12 at reduced resolution. Index 0 only warms the model.
    lines = [f"Order AB-{1829+i*137}", f"Quantity {12+i*3}", f"Total USD {121+i*43}.{i*17%100:02d}"]
    if i > 12:
        lines = [f"Ref {i}Q8Z-{i*923}BX", f"Item x{i*17}L / {i*3} pcs", f"Due EUR {i*431}.{i*11%100:02d}"]
    if i > 24:
        lines = [f"Ref K0Q1-{i*719}BZ", f"Item S5I8-{i}XL", f"Due GBP {i*59}.{i*13%100:02d}"]
    image = Image.new("RGB", (480, 176), "white")
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype("DejaVuSans.ttf", 30)
    for j, line in enumerate(lines):
        draw.text((22, 12+j*50), line, font=font, fill="black")
    condition = ["clean", "blur", "tilt"][(i-1) % 3] if i else "warmup"
    if condition == "blur":
        image = image.filter(ImageFilter.GaussianBlur(1.7))
    if condition == "tilt":
        image = image.rotate(4, resample=Image.Resampling.BICUBIC, fillcolor="white")
    if i > 12:
        width = [208, 160, 128][(i-13)//4] if i <= 24 else (96 if i<=27 else 80)
        image = image.resize((width, round(width*176/480)), Image.Resampling.LANCZOS)
        image = image.resize((480, 176), Image.Resampling.BICUBIC)
        condition += f"-{width}px"
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    return condition, " ".join(lines), base64.b64encode(buf.getvalue()).decode()


def run(binary, root, model):
    label, backbone, projector = model
    paths = [root / backbone, root / projector]
    cmd = [binary, "-m", paths[0], "--mmproj", paths[1], "-t", "4", "-tb", "4", "-ngl", "0",
           "--no-mmproj-offload", "-np", "1", "-c", "2048", "--host", "127.0.0.1", "--port", "49817"]
    process = subprocess.Popen(cmd, stdout=sys.stderr)
    try:
        for _ in range(300):
            if process.poll() is not None:
                raise RuntimeError("Model server stopped")
            try:
                with client.open(LOCAL + "/health", timeout=1) as res:
                    if res.status == 200:
                        break
            except OSError:
                time.sleep(.2)
        else:
            raise TimeoutError("Server failed to load")
        rows = []
        for i in ([0, *range(25, 31)] if "--stress" in sys.argv[3:] else range(25)):
            kind, ref, png = sample(i)
            content = [{"type":"image_url","image_url":{"url":"data:image/png;base64," + png}},
                       {"type":"text","text":"OCR:"}]
            params = {"messages":[{"role":"user","content":content}], "temperature":0,
                      "chat_template_kwargs":{"enable_thinking":False}, "max_tokens":80, "seed":17, "cache_prompt":False}
            request = Request(LOCAL + "/v1/chat/completions", json.dumps(params).encode(),
                              {"Content-Type":"application/json"})
            start = time.perf_counter()
            with client.open(request, timeout=120) as res:
                reply = json.load(res)["choices"][0]["message"]["content"]
            elapsed = time.perf_counter() - start
            text = " ".join(reply.split())
            print(label, i, round(elapsed, 2), text[:110], file=sys.stderr, flush=True)
            if i:
                chars, words = errors(ref, text)
                rows.append(dict(condition=kind, reference=ref, output=text, seconds=elapsed,
                                 char_errors=chars, word_errors=words))
        rss = next(int(line.split()[1]) for line in Path(f"/proc/{process.pid}/status").read_text().splitlines()
                   if line.startswith("VmHWM:"))
        times = sorted(r["seconds"] for r in rows)
        return dict(model=label, disk_MiB=sum(p.stat().st_size for p in paths)/2**20,
                    peak_RSS_MiB=rss/1024, median_s=statistics.median(times),
                    p95_s=times[math.ceil(.95*len(rows))-1], documents_per_minute=60*len(rows)/sum(times),
                    CER=sum(r["char_errors"] for r in rows)/sum(len(r["reference"]) for r in rows),
                    WER=sum(r["word_errors"] for r in rows)/sum(len(r["reference"].split()) for r in rows),
                    exact=sum(r["char_errors"]==0 for r in rows), samples=rows)
    finally:
        process.terminate()
        process.wait(timeout=20)


if __name__ == "__main__":
    print(json.dumps([run(sys.argv[1], Path(sys.argv[2]), m) for m in MODELS], indent=2))
