#!/usr/bin/env python3
"""Side-by-side review sheet: storyboard panel (left) vs our render (right), one row per time.
usage: compare.py OUT.png T:RENDER.png [T:RENDER.png ...]  [--sb DIR_WITH_sheet_NN.jpg] [--w 640]"""
import sys, os
from PIL import Image, ImageDraw

SB_DEFAULT = '/tmp/claude-0/-home-user-ai-memory/502e25ca-1ef7-5653-905d-de6e34089cdc/scratchpad/storyboard_raw/'

def panel(t, sb):
    s = int(t // 8) + 1
    idx = int(round((t - 8 * (s - 1)) / 0.5)); c, r = idx % 4, idx // 4
    return Image.open(os.path.join(sb, 'sheet_%02d.jpg' % s)).crop((c * 400, r * 225, c * 400 + 400, r * 225 + 225))

def main():
    a = sys.argv[1:]; sb = SB_DEFAULT; w = 640
    if '--sb' in a: i = a.index('--sb'); sb = a[i + 1]; del a[i:i + 2]
    if '--w' in a: i = a.index('--w'); w = int(a[i + 1]); del a[i:i + 2]
    out, items = a[0], a[1:]
    h = int(w * 9 / 16)
    S = Image.new('RGB', (w * 2, h * len(items)), (10, 10, 12)); d = ImageDraw.Draw(S)
    for k, it in enumerate(items):
        t, path = it.split(':', 1); t = float(t)
        S.paste(panel(t, sb).resize((w, h), Image.LANCZOS), (0, k * h))
        S.paste(Image.open(path).convert('RGB').resize((w, h), Image.LANCZOS), (w, k * h))
        d.rectangle((0, k * h, 120, k * h + 18), fill=(0, 0, 0)); d.text((4, k * h + 3), 'REF  t=%.1f' % t, fill=(255, 235, 120))
        d.rectangle((w, k * h, w + 120, k * h + 18), fill=(0, 0, 0)); d.text((w + 4, k * h + 3), 'MINE t=%.1f' % t, fill=(140, 255, 200))
    S.save(out)

if __name__ == '__main__':
    main()
