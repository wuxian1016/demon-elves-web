import cv2, numpy as np, os, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, '.'); from lift_sim import lift
A = sys.argv[1]; OLD = 'pf2'; out = sys.argv[2]
FONT = '/System/Library/Fonts/PingFang.ttc' if os.path.exists('/System/Library/Fonts/PingFang.ttc') else '/System/Library/Fonts/Hiragino Sans GB.ttc'
def load(p): im = cv2.imread(p, cv2.IMREAD_UNCHANGED); return im if im.shape[2] == 4 else np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
nb = [('大本营', A + '/r43-approved-nondefense/house-1-0.png'), ('民房', A + '/r43-approved-nondefense/houseForPeasants-1-0.png'), ('炮塔', A + '/cannon-l1/0.webp')]
old = [lift(load(OLD + '/r43-approved-nondefense__exchange-%d-0.png' % lv), lv) for lv in (1, 2, 3)]
new = [load(A + '/r43-approved-nondefense/exchange-%d-0.png' % lv) for lv in (1, 2, 3)]
rows = [('上一版 R79-PF2（游戏里实际显示，含运行时提亮）', old), ('这一版 R79-PF3', new)]
cell, pad, lab = 230, 8, 34
W = cell * 6; H = len(rows) * (cell + lab + 26) + 10
canvas = np.zeros((H, W, 3), np.uint8); canvas[:] = (74, 160, 110)
def paste(im, x0, y0):
    h, w = im.shape[:2]; s = min((cell - 2 * pad) / w, (cell - 2 * pad) / h) * (0.86 if h * w < 30000 else 1)
    im = cv2.resize(im, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA); hh, ww = im.shape[:2]
    oy, ox = y0 + cell - hh - pad, x0 + (cell - ww) // 2
    a = im[..., 3:4] / 255.0; roi = canvas[oy:oy + hh, ox:ox + ww].astype(np.float64)
    canvas[oy:oy + hh, ox:ox + ww] = (im[..., :3] * a + roi * (1 - a)).astype(np.uint8)
texts = []
for r, (title, ex) in enumerate(rows):
    y0 = 10 + r * (cell + lab + 26)
    texts.append((12, y0, title, 24))
    for i, (name, p) in enumerate(nb): paste(load(p), i * cell, y0 + lab); texts.append((i * cell + cell // 2 - 24, y0 + lab + cell, name, 20))
    for j, im in enumerate(ex): paste(im, (3 + j) * cell, y0 + lab); texts.append(((3 + j) * cell + cell // 2 - 44, y0 + lab + cell, '交易所 %d 级' % (j + 1), 20))
pil = Image.fromarray(cv2.cvtColor(canvas, cv2.COLOR_BGR2RGB)); d = ImageDraw.Draw(pil)
for x, y, t, sz in texts:
    f = ImageFont.truetype(FONT, sz); d.text((x + 1, y + 1), t, font=f, fill=(20, 40, 20)); d.text((x, y), t, font=f, fill=(255, 255, 255))
pil.save(out, quality=92)
# brightness/saturation stats as the player sees them
def st(im):
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(int); op = (im[..., 3] > 250) & (hsv[..., 2] > 40)
    return int(np.median(hsv[..., 2][op])), int(np.median(hsv[..., 1][op]))
print('neighbours V50/S50:', [(n, st(load(p))) for n, p in nb])
print('PF2 in game  V50/S50:', [st(x) for x in old])
print('PF3 in game  V50/S50:', [st(x) for x in new])
