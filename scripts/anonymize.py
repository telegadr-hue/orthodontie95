"""Floute la zone des yeux d'une photo (pixellisation forte + flou, irréversible).
Usage : python3 scripts/anonymize.py entree.jpg sortie.jpg x0 y0 x1 y1"""
import sys
from PIL import Image, ImageFilter, ImageDraw

src, dst, *box = sys.argv[1:]
x0, y0, x1, y1 = map(int, box)
im = Image.open(src).convert('RGB')
zone = im.crop((x0, y0, x1, y1))
w, h = zone.size
small = zone.resize((max(1, w // 45), max(1, h // 45)), Image.BILINEAR)
pix = small.resize((w, h), Image.NEAREST).filter(ImageFilter.GaussianBlur(18))
mask = Image.new('L', (w, h), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=h // 2, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(10))
im.paste(pix, (x0, y0), mask)
im.save(dst, quality=86, optimize=True, progressive=True)
