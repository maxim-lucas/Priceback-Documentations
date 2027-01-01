"""Puts renders side by side to look at them: python sheet.py out.png WIDTH COLUMNS a.png b.png …"""
import sys
from PIL import Image

out, width, cols, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = []
for f in files:
    im = Image.open(f).convert("RGBA")
    ims.append(im.resize((width, round(width * im.height / im.width)), Image.LANCZOS))
rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
sheet = Image.new("RGB", (cols * (width + 16) + 16, sum(max(i.height for i in r) + 16 for r in rows) + 16), "#8a8f8c")
y = 16
for r in rows:
    for i, im in enumerate(r):
        sheet.paste(im, (16 + i * (width + 16), y), im)
    y += max(i.height for i in r) + 16
sheet.save(out)
print(out, sheet.size)
