"""Lay several screenshots side by side for review: sheet.py out.png a.png b.png ..."""
import sys
from PIL import Image
out, *names = sys.argv[1:]
ims = [Image.open(n).convert("RGB") for n in names]
h = max(i.height for i in ims)
w = Image.new("RGB", (sum(i.width for i in ims) + 6 * (len(ims) - 1), h), (90, 90, 90))
x = 0
for i in ims:
    w.paste(i, (x, 0)); x += i.width + 6
w.save(out)
