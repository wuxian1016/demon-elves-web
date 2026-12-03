# pf3_build.py <r79 root>: R79-PF3 exchange palette = the town's own colours (HQ moss-green roof ramp, warm cream stone,
# honey wood at the family's brightness). Writes packsrc images (+ unify edge pass where PF2 had one) and a record JSON.
import cv2, numpy as np, json, sys, os, shutil
sys.path.insert(0, os.path.join(sys.argv[1], 'tools')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pf3_recolor import ramp_from, build
from unmatte import refine
from PIL import Image
R = sys.argv[1]; SRC = R + '/packsrc'; EO = R + '/art/exchange/orig'; UO = R + '/art/unify/orig'
moss = ramp_from(SRC + '/assets/r43-approved-nondefense/house-1-0.png', 24, 45, 90, 60, 0.6)
pf2 = json.load(open(R + '/art/exchange/palette.json'))
OVER = dict(wood_lift=(1.08, 10), shadow_lift=18, sat_all=1.0, gold=(1.06, 8), cream=4)
WARM = (19, 40, 1.0)
def params(lv):
    p = dict(pf2[str(lv)]); [p.pop(k, None) for k in ('roof_hue', 'roof_sat', 'roof_val')]
    for k in ('wood_lift', 'gold', 'interior'):
        if k in p: p[k] = tuple(p[k])
    p.update(OVER); return p
JOBS = [  # (source original, level, packsrc target, edge pass)
 (EO + '/r43-approved-nondefense__exchange-1-0.png', 1, 'assets/r43-approved-nondefense/exchange-1-0.png', False),
 (EO + '/r43-approved-nondefense__exchange-1-1.png', 1, 'assets/r43-approved-nondefense/exchange-1-1.png', False),
 (EO + '/r43-approved-nondefense__exchange-1-2.png', 1, 'assets/r43-approved-nondefense/exchange-1-2.png', False),
 (EO + '/r43-approved-nondefense__exchange-1-3.png', 1, 'assets/r43-approved-nondefense/exchange-1-3.png', False),
 (EO + '/r43-approved-nondefense__exchange-2-0.png', 2, 'assets/r43-approved-nondefense/exchange-2-0.png', False),
 (EO + '/r43-approved-nondefense__exchange-3-0.png', 3, 'assets/r43-approved-nondefense/exchange-3-0.png', False),
 (EO + '/buildings__exchange-1.webp', 1, 'assets/buildings/exchange-1.webp', False),
 (EO + '/buildings__exchange-2.webp', 2, 'assets/buildings/exchange-2.webp', False),
 (EO + '/buildings__exchange-3.webp', 3, 'assets/buildings/exchange-3.webp', False),
 (EO + '/placement__exchange__00.webp', 1, 'assets/placement/exchange/00.webp', True),
 (EO + '/placement__exchange__01.webp', 1, 'assets/placement/exchange/01.webp', True),
 (EO + '/placement__exchange__02.webp', 1, 'assets/placement/exchange/02.webp', True),
 (EO + '/placement__exchange__03.webp', 1, 'assets/placement/exchange/03.webp', True),
 (None, 2, 'assets/static-v20/exchange-2.png', True),   # PF2 left these two teal; source = pre-edge original kept by unify
 (None, 3, 'assets/static-v20/exchange-3.png', True),
]
def save(im, dst, like_bytes):
    if dst.endswith('.webp'):
        pil = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA))
        if like_bytes[12:16] == b'VP8L': pil.save(dst, 'WEBP', lossless=True, quality=100, method=4, exact=True)
        else: pil.save(dst, 'WEBP', quality=92, method=4, alpha_quality=100)
    else: cv2.imwrite(dst, im)
def grey_roof(im):
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    H = im.shape[0]; yy = np.arange(H)[:, None] / H
    m = ((h >= 78) & (h <= 118) & (s >= 10) & (im[..., 3] > 200) & (yy < 0.5)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))                       # fill the white glints
    m = m & (s < 90).astype(np.uint8) & (im[..., 3] > 200).astype(np.uint8)
    w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8)
    return np.clip(w * 1.2, 0, 1)
rec = []
for src, lv, rel, edge in JOBS:
    if src is None:
        src = UO + '/' + rel
        keep = R + '/art/exchange/orig/' + rel.replace('assets/', '').replace('/', '__')
        if not os.path.exists(keep): shutil.copy(src, keep)          # keep the teal original next to the others
        src = keep
    orig = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    cfg = {'base': params(lv), 'roof': 'moss', 'stone_warm': WARM}
    if rel == 'assets/buildings/exchange-1.webp': cfg['roof_override'] = grey_roof(orig)   # its roof is a low-saturation blue-grey
    out = build(orig, cfg, {'moss': moss})
    dst = SRC + '/' + rel; like = open(dst, 'rb').read()
    if edge:
        os.makedirs(os.path.dirname(UO + '/' + rel), exist_ok=True)
        save(out, UO + '/' + rel, like)                               # unify keeps its pre-edge input here
        out, _ = refine(out, matte=(255, 255, 255))
    save(out, dst, like)
    rec.append({'file': rel, 'level': lv, 'source': os.path.relpath(src, R), 'edgePass': edge, 'bytes': os.path.getsize(dst)})
    print(rel, lv, 'edge' if edge else '', os.path.getsize(dst))
json.dump({'revision': 'R79-PF3', 'roofRamp': 'moss-green tiles sampled from assets/r43-approved-nondefense/house-1-0.png (HQ), luminance-percentile mapped',
           'stoneWarm': {'hue': WARM[0], 'satAdd': WARM[1], 'amount': WARM[2]}, 'common': {k: list(v) if isinstance(v, tuple) else v for k, v in OVER.items()},
           'perLevel': {lv: {k: (list(v) if isinstance(v, tuple) else v) for k, v in params(lv).items()} for lv in (1, 2, 3)},
           'runtimeMidtoneLift': 'off (approved-nondefense-r43.js) - the files carry the final colours', 'files': rec},
          open(R + '/art/exchange/palette-pf3.json', 'w'), ensure_ascii=False, indent=1)
