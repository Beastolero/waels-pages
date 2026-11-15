"""Measure the hill crest of a footer painting for the altimeter.

    python measure_crest.py <footer.webp> [--cols 480] [--sky-rows 0.45] [--preview out.png]

For each column, finds the first row (below the empty sky) whose brightness jumps above the sky's,
then median-smooths to drop trees and cabins. Prints a JS array of fractions of image height, and the
image size for IMG_W/IMG_H. Always check the preview by eye before pasting CREST into main.js.
"""
import argparse
import statistics

from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("img"); ap.add_argument("--cols", type=int, default=480)
ap.add_argument("--sky-rows", type=float, default=0.45, help="top fraction that is certainly sky")
ap.add_argument("--jump", type=float, default=40, help="brightness rise over the sky that counts as land")
ap.add_argument("--smooth", type=int, default=9); ap.add_argument("--preview")
a = ap.parse_args()

src = Image.open(a.img).convert("L")
W, H = src.size
g = src.resize((a.cols, 1000), Image.BILINEAR)
px = g.load(); gh = g.height
s0 = int(gh * a.sky_rows)
crest = []
for x in range(a.cols):
    sky = statistics.median(px[x, y] for y in range(int(s0 * .3), s0))
    y = next((y for y in range(s0, gh) if px[x, y] - sky > a.jump), gh - 1)
    crest.append(y / gh)
k = a.smooth // 2
sm = [statistics.median(crest[max(0, i - k): i + k + 1]) for i in range(len(crest))]
print(f"const IMG_W = {W}, IMG_H = {H};")
print("const CREST = [" + ", ".join(f"{v:.4f}" for v in sm) + "];")
if a.preview:
    im = Image.open(a.img).convert("RGB"); d = ImageDraw.Draw(im)
    d.line([(i / (len(sm) - 1) * W, v * H) for i, v in enumerate(sm)], fill=(236, 154, 50), width=max(3, W // 600))
    im.save(a.preview)
    print(f"preview: {a.preview}")
