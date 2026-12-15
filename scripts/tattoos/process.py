"""Trim, clean and compress generated tattoo flash into small black-on-white PNGs."""
import sys
from pathlib import Path
from PIL import Image, ImageOps

src_dir, out_dir, tsv = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
out_dir.mkdir(parents=True, exist_ok=True)
ids = {}
for line in tsv.read_text(encoding='utf-8').splitlines():
    parts = line.split('\t')
    ids[parts[0]] = parts[1]

total = 0
for raw in sorted(src_dir.glob('*.png')):
    index = raw.stem
    if index not in ids:
        continue
    img = Image.open(raw)
    # Some renders come back as ink on a transparent background: flatten onto white first.
    if img.mode in ('RGBA', 'LA', 'P'):
        rgba = img.convert('RGBA')
        flat = Image.new('RGBA', rgba.size, (255, 255, 255, 255))
        img = Image.alpha_composite(flat, rgba)
    img = img.convert('L')
    # Paper → pure white, ink → pure black, keep a little antialiasing.
    img = img.point(lambda v: 255 if v > 225 else (0 if v < 70 else v))
    ink = ImageOps.invert(img).point(lambda v: 255 if v > 40 else 0)
    box = ink.getbbox()
    if box:
        pad = int(max(img.size) * 0.03)
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(img.width, box[2] + pad), min(img.height, box[3] + pad))
        img = img.crop(box)
    # Square canvas so grid tiles line up.
    side = max(img.size)
    canvas = Image.new('L', (side, side), 255)
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    if side > 1024:
        canvas = canvas.resize((1024, 1024), Image.LANCZOS)
    # 4 grey levels compress far better than 256 and look identical on a 1-bit printer.
    q = canvas.point(lambda v: (v // 64) * 85)
    out = out_dir / f"{ids[index]}.png"
    q.convert('P', palette=Image.ADAPTIVE, colors=4).save(out, optimize=True, bits=2)
    total += out.stat().st_size
    print(f"{ids[index]}: {out.stat().st_size // 1024} KB")
print(f"total {total // 1024} KB")
