# make_cmp_pf5.py <r79 root> <out dir>: R79-PF5 建筑对比图
#   建筑-20座-R79-PF3(左)·PF4(中)·PF5(右).jpg —— PF4 一列取自 R79-PF4 发布包（node tools/unpack.js 解出到 pf5/pf4unpack）
#   建筑-质感放大3倍-改前(左)vs新(右).jpg
import json, os, glob, sys
from PIL import Image, ImageDraw, ImageFont
os.chdir(sys.argv[1]); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
rows = json.load(open('pf5/changes-pf5.json')); rels = [r[0] for r in rows]
def find(stem):
    d, b = stem.split('__', 1); b = os.path.splitext(b)[0]
    for r in rels:
        if r.startswith(d + '/') and os.path.splitext(r.split('/', 1)[1])[0] == b: return r
picks = [find(os.path.basename(f)) for f in sorted(glob.glob('pf5/proto/*.png'))]
assert all(picks), picks
FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
font = ImageFont.truetype(FONT, 30)
def load(p):
    im = Image.open(p).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); return Image.alpha_composite(bg, im).convert('RGB')
CELL = 230
def cell(p):
    im = load(p); s = min(CELL / im.width, CELL / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    c = Image.new('RGB', (CELL, CELL), (255, 255, 255)); c.paste(im, ((CELL - im.width) // 2, (CELL - im.height) // 2)); return c
trip = [[cell('art/pf4-matte/orig/' + r), cell('pf5/pf4unpack/assets/' + r), cell('packsrc/assets/' + r)] for r in picks]
G = 4; R = 5; gap = 14; sep = 36; head = 80
gw = CELL * 3 + gap * 2
W = gw * G + sep * (G - 1) + 40; H = head + R * (CELL + gap) + 20
sheet = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(sheet)
labels = ['PF3 原色', 'PF4（被否）', 'PF5 新质感']
for g in range(G):
    x0 = 20 + g * (gw + sep)
    for j, t in enumerate(labels):
        tw = d.textlength(t, font=font); d.text((x0 + j * (CELL + gap) + (CELL - tw) / 2, 26), t, fill=(70, 62, 54), font=font)
    for i in range(R):
        k = g * R + i
        if k >= len(trip): break
        for j in range(3): sheet.paste(trip[k][j], (x0 + j * (CELL + gap), head + i * (CELL + gap)))
    if g < G - 1: d.line([(x0 + gw + sep / 2, 20), (x0 + gw + sep / 2, H - 20)], fill=(210, 205, 198), width=2)
sheet.save(os.path.join(OUT, '建筑-20座-R79-PF3(左)·PF4(中)·PF5(右).jpg'), quality=88)
crops = [('r43-approved-nondefense/houseForPeasants-1-0.png', 0.5, 0.35), ('r43-approved-nondefense/exchange-2-0.png', 0.5, 0.3), ('static-staged/tower-4.webp', 0.5, 0.45)]
tiles = []
for r, fx, fy in crops:
    b = 'pf5/base/' + r.replace('/', '__')
    A = load(b if os.path.exists(b) else 'art/pf4-matte/orig/' + r); B = load('packsrc/assets/' + r)
    S = 110; cx, cy = int(A.width * fx), int(A.height * fy); box = (cx - S // 2, cy - S // 2, cx + S // 2, cy + S // 2)
    a = A.crop(box).resize((S * 3, S * 3), Image.LANCZOS); bb = B.crop(box).resize((S * 3, S * 3), Image.LANCZOS)
    t = Image.new('RGB', (S * 6 + 12, S * 3), (255, 255, 255)); t.paste(a, (0, 0)); t.paste(bb, (S * 3 + 12, 0)); tiles.append(t)
Wz = tiles[0].width; Hz = sum(t.height for t in tiles) + 16 * (len(tiles) - 1) + 70
z = Image.new('RGB', (Wz + 40, Hz + 20), (255, 255, 255)); dz = ImageDraw.Draw(z)
for x, t in ((20 + 165, '改前'), (20 + 330 + 12 + 165, 'R79-PF5')):
    dz.text((x - dz.textlength(t, font=font) / 2, 20), t, fill=(70, 62, 54), font=font)
y = 70
for t in tiles: z.paste(t, (20, y)); y += t.height + 16
z.save(os.path.join(OUT, '建筑-质感放大3倍-改前(左)vs新(右).jpg'), quality=90)
print('ok', len(picks))
