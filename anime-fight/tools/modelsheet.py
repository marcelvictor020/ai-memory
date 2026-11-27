#!/usr/bin/env python3
"""Compose per-character model sheets from the raw test-card renders.  usage: modelsheet.py RAW_DIR OUT_DIR"""
import sys, os
from PIL import Image, ImageDraw
raw, out = sys.argv[1], sys.argv[2]
W, H = 1920, 1080
BG = (24, 22, 28)
INFO = {'A': ('A  -  the hero', 'spiky dark-brown hair, grey/off-white track jacket with dark striped sleeves, black tee + pants, dark sneakers'),
        'B': ('B  -  the rival', 'long black hair, all black, green glowing eyes at night, red threads from a finger-gun'),
        'C': ('C  -  the masked one', 'huge blonde-orange hair, white grinning oni mask, red-and-white haori, green hands + green crescent slashes')}
POSES = {'A': ['stand', 'guard', 'punchR', 'kickHi'], 'B': ['relax', 'fingerGun', 'hookR', 'lunge'], 'C': ['armsUp', 'slash', 'spin', 'crouch']}
EX = ['calm', 'smirk', 'rage', 'scream', 'shock', 'cry']; HS = ['fist', 'relaxed', 'open', 'claw', 'point', 'knife']
def load(n): return Image.open(os.path.join(raw, n + '.png')).convert('RGB')
def label(d, x, y, t): d.text((x, y), t, fill=(255, 226, 150))
for w in 'ABC':
    S = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(S)
    d.text((30, 18), INFO[w][0], fill=(255, 255, 255)); d.text((30, 38), INFO[w][1], fill=(190, 190, 200))
    label(d, 30, 78, 'EXPRESSIONS  calm / smirk / rage / scream / shock / cry')
    for i, e in enumerate(EX):
        im = load(f'face_{w}_{e}').crop((330, 0, 970, 720)).resize((320, 360), Image.LANCZOS)
        S.paste(im, (30 + (i % 3) * 322, 96 + (i // 3) * 362))
    label(d, 1010, 78, 'FULL BODY')
    for i, p in enumerate(POSES[w]):
        im = load(f'body_{w}_{p}').crop((400, 40, 880, 680)).resize((220, 293), Image.LANCZOS)
        S.paste(im, (1010 + i * 222, 96))
    label(d, 1010, 400, 'HANDS  fist / relaxed / open reach / claw / point / knife-hand')
    for i, h in enumerate(HS):
        im = load(f'hand_{w}_{h}').crop((260, 170, 940, 720)).resize((296, 240), Image.LANCZOS)
        S.paste(im, (1010 + (i % 3) * 298, 418 + (i // 3) * 242))
    S.save(os.path.join(out, f'model_sheet_{w}.jpg'), quality=90, optimize=True)
    print('wrote', os.path.join(out, f'model_sheet_{w}.jpg'))
