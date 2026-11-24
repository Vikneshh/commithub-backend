# Crops the pollinations.ai watermark (bottom-right, y >= ~476 on a 512 image) out of each
# raw face and saves a clean 512x512 JPEG.  usage: python scripts/cropFaces.py <raw dir> <seed-faces dir>
import sys, pathlib
from PIL import Image

raw, out = map(pathlib.Path, sys.argv[1:3])
n = 0
for src in sorted(raw.glob("*/*.jpg")):
    dst = out / src.parent.name / src.name
    dst.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src).convert("RGB")
    w, h = im.size
    s = round(min(w, h) * 460 / 512)          # square that stops above the watermark
    left = (w - s) // 2
    im.crop((left, 0, left + s, s)).resize((512, 512), Image.LANCZOS).save(dst, "JPEG", quality=85, optimize=True)
    n += 1
print(f"cropped {n} -> {out}")
