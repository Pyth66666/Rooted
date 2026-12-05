"""Exports every slide of a deck through PowerPoint and tiles them into contact sheets for review.
Usage: python render_sheet.py ROOTED-interactive.pptx out_prefix [first last]
"""
import sys
from pathlib import Path

import win32com.client
from PIL import Image, ImageDraw

deck = Path(sys.argv[1]).resolve()
prefix = Path(sys.argv[2]).resolve()
prefix.parent.mkdir(parents=True, exist_ok=True)
app = win32com.client.gencache.EnsureDispatch("PowerPoint.Application")
pres = app.Presentations.Open(str(deck), True, False, False)
try:
    n = pres.Slides.Count
    first, last = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1, n)
    files = []
    for i in range(first, last + 1):
        f = prefix.parent / f"{prefix.name}-{i:02d}.png"
        pres.Slides(i).Export(str(f), "PNG", 1280, 720)
        files.append((i, f))
finally:
    pres.Close()

per = 9
for start in range(0, len(files), per):
    chunk = files[start:start + per]
    sheet = Image.new("RGB", (3 * 640, ((len(chunk) + 2) // 3) * 372), "white")
    for k, (i, f) in enumerate(chunk):
        im = Image.open(f).resize((636, 358))
        x, y = (k % 3) * 640, (k // 3) * 372
        sheet.paste(im, (x + 2, y + 12))
        ImageDraw.Draw(sheet).text((x + 4, y), f"slide {i}", fill="black")
    out = prefix.parent / f"{prefix.name}-sheet{start // per + 1}.png"
    sheet.save(out)
    print(out)
