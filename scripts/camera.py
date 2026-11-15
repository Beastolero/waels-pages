"""Turn recorded takes of the Metra app into short looping videos with camera motion.

    .venv/bin/python landing/video/camera.py <frames-dir> [output...]

Each take (from record.mjs) is a set of screencast frames with timestamps, a cursor log and the boxes of
elements at named marks. An output is a list of camera keyframes: at a time (absolute, or relative to a
mark) the camera eases to a rectangle (the whole app, or an element box from a mark, padded). The cursor is
drawn from the log with click ripples, and the last moments crossfade into the first frame so it loops.
Writes landing/assets/<name>.mp4 and <name>.webp (poster).
"""
import bisect
import json
import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FPS = 30


def ease(k):
    k = min(1.0, max(0.0, k))
    return 4 * k * k * k if k < 0.5 else 1 - (-2 * k + 2) ** 3 / 2


# ----------------------------------------------------------------- outputs
# rect: "full", or (mark, element) with optional pad, or [x, y, w, h] in CSS px.
OUTPUTS = {
    "vid-hero": dict(take="ask", size=(1600, 1000), trim=(0.4, 10.3), keys=[
        dict(t=0.0, rect="full"),
        dict(t=("answer", -1.5), dur=1.3, rect=[("answer", "chat"), ("answer", "plan")], pad=10),
        dict(t=("lit", -0.2), dur=1.4, rect=("lit", "plan"), pad=-30),
        dict(t=("lit", 2.4), dur=1.3, rect="full"),
    ]),
    "vid-trace": dict(take="ask", size=(600, 1100), trim=(1.2, 10.3), keys=[
        dict(t=0.0, rect=("start", "chat"), pad=8),
        dict(t=("calc", -0.6), dur=1.2, rect=("calc", "bot"), pad=26),
        dict(t=("lit", 1.6), dur=1.4, rect=("start", "chat"), pad=8),
    ]),
    "vid-order": dict(take="order", size=(1300, 760), keys=[
        dict(t=0.0, rect="full"),
        dict(t=("order", -0.2), dur=1.2, rect=("order", "line"), pad=40),
        dict(t=("priced", -0.4), dur=1.2, rect=[("priced", "line"), ("priced", "total")], pad=26),
        dict(t=("priced", 2.0), dur=1.2, rect="full"),
    ]),
    "vid-3d": dict(take="model", size=(960, 840), keys=[
        dict(t=0.0, rect=("start", "canvas"), pad=-10),
        dict(t=("start", 0.5), dur=4.0, rect=("start", "canvas"), pad=-120),
        dict(t=("end", -1.6), dur=1.6, rect=("start", "canvas"), pad=-10),
    ]),
    "vid-review": dict(take="review", size=(780, 900), trim=(("inbox", -0.3), None), keys=[
        dict(t=0.0, rect=("inbox", "list"), pad=-4),
        dict(t=("plan", -0.6), dur=1.0, rect=("plan", "plan"), pad=0),
        dict(t=("plan", 0.9), dur=1.2, rect=("plan", "ctx"), pad=0),
    ]),
    "vid-phone": dict(take="phone", size=(586, 1268), keys=[dict(t=0.0, rect="full")]),
}


def load_take(frames_dir, name):
    d = json.loads((frames_dir / name / "take.json").read_text())
    d["dir"] = frames_dir / name
    d["times"] = [f["t"] for f in d["frames"]]
    return d


def resolve_rect(take, spec, pad=0):
    if spec == "full":
        return [0, 0, take["w"], take["h"]]
    if isinstance(spec, list) and spec and isinstance(spec[0], (int, float)):
        r = spec
    else:
        specs = spec if isinstance(spec, list) else [spec]
        boxes = [take["marks"][m]["rects"][e] for m, e in specs]
        boxes = [b for b in boxes if b]
        x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes)
        x1 = max(b[0] + b[2] for b in boxes); y1 = max(b[1] + b[3] for b in boxes)
        r = [x0, y0, x1 - x0, y1 - y0]
    return [r[0] - pad, r[1] - pad, r[2] + 2 * pad, r[3] + 2 * pad]


def fit_aspect(take, r, aspect):
    x, y, w, h = r
    cx, cy = x + w / 2, y + h / 2
    if w / h < aspect: w = h * aspect
    else: h = w / aspect
    W, H = take["w"], take["h"]
    if w > W: w, h = W, W / aspect
    if h > H: h, w = H, H * aspect
    x = min(max(cx - w / 2, 0), W - w); y = min(max(cy - h / 2, 0), H - h)
    return [x, y, w, h]


def key_time(take, t):
    if isinstance(t, tuple):
        return take["marks"][t[0]]["t"] + t[1]
    return t


def camera_at(keys, t):
    cur = keys[0]["rect"]
    for i in range(1, len(keys)):
        k = keys[i]
        if t < k["t"]:
            break
        e = ease((t - k["t"]) / k["dur"])
        prev = cur
        cur = [a + (b - a) * e for a, b in zip(prev, k["rect"])]
    return cur


def cursor_at(log, t):
    pts = [c for c in log if c["t"] <= t]
    if not pts:
        return log[0]["x"], log[0]["y"], None
    last = pts[-1]
    nxt = next((c for c in log if c["t"] > t), None)
    if last["kind"] == "from" and nxt is not None:
        e = ease((t - last["t"]) / max(1e-3, nxt["t"] - last["t"]))
        x = last["x"] + (nxt["x"] - last["x"]) * e; y = last["y"] + (nxt["y"] - last["y"]) * e
    else:
        x, y = last["x"], last["y"]
    clicks = [c for c in log if c["kind"] in ("click", "down") and 0 <= t - c["t"] < 0.5]
    return x, y, (t - clicks[-1]["t"]) if clicks else None


ARROW = [(0, 0), (0, 17), (4.2, 13), (7.2, 19.5), (10, 18.3), (7.1, 12), (12.5, 12)]


def draw_cursor(img, x, y, scale, ripple):
    d = ImageDraw.Draw(img, "RGBA")
    if ripple is not None:
        k = ripple / 0.5
        r = (8 + 22 * k) * scale
        d.ellipse([x - r, y - r, x + r, y + r], outline=(246, 194, 122, int(220 * (1 - k))), width=max(2, int(2.5 * scale)))
    s = 1.15 * scale
    pts = [(x + px * s, y + py * s) for px, py in ARROW]
    shadow = [(px + 1.2 * scale, py + 1.8 * scale) for px, py in pts]
    d.polygon(shadow, fill=(0, 0, 0, 70))
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(13, 22, 64, 255))
    d.line(pts + [pts[0]], fill=(13, 22, 64, 255), width=max(1, int(1.3 * scale)))


def render(frames_dir, name, cfg):
    take = load_take(frames_dir, cfg["take"])
    W, H = cfg["size"]; aspect = W / H; dpr = take["dpr"]
    keys = []
    for k in cfg["keys"]:
        keys.append(dict(t=key_time(take, k["t"]), dur=k.get("dur", 0.001),
                         rect=fit_aspect(take, resolve_rect(take, k["rect"], k.get("pad", 0)), aspect)))
    t0, t1 = cfg.get("trim", (0.0, None))
    t0 = key_time(take, t0); t1 = take["end"] if t1 is None else key_time(take, t1)
    fade = 0.6
    n = int((t1 - t0) * FPS)
    cache = {}

    def frame_at(t):
        i = max(0, bisect.bisect_right(take["times"], t) - 1)
        f = take["frames"][i]["file"]
        if f not in cache:
            if len(cache) > 6:
                cache.pop(next(iter(cache)))
            cache[f] = Image.open(take["dir"] / f).convert("RGB")
        return cache[f]

    def shot(t):
        x, y, w, h = camera_at(keys, t)
        src = frame_at(t)
        k = src.width / take["w"]
        img = src.resize((W, H), Image.BICUBIC, box=(x * k, y * k, (x + w) * k, (y + h) * k))
        cx, cy, rip = cursor_at(take["cursor"], t)
        zoom = W / w
        draw_cursor(img, (cx - x) * zoom, (cy - y) * zoom, max(1.0, zoom * 0.9), rip)
        return img

    first = shot(t0)
    out = ASSETS / f"{name}.mp4"
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(out)],
                          stdin=subprocess.PIPE)
    for i in range(n):
        t = t0 + i / FPS
        img = first if i == 0 else shot(t)
        left = (t1 - t) / fade
        if left < 1:
            img = Image.blend(first, img, max(0.0, left))
        ff.stdin.write(img.tobytes())
    ff.stdin.close(); ff.wait()
    first.save(ASSETS / f"{name}.webp", "WEBP", quality=84, method=6)
    print(f"{name}: {n} frames, {out.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    frames_dir = Path(sys.argv[1])
    names = sys.argv[2:] or list(OUTPUTS)
    for name in names:
        cfg = OUTPUTS[name]
        if (frames_dir / cfg["take"] / "take.json").exists():
            render(frames_dir, name, cfg)
        else:
            print(f"{name}: no take '{cfg['take']}' yet")
