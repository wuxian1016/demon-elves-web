# build_texture_pf5.py <r79 root>: R79-PF5 building pass = material only. Every building keeps its original colours
# (no hue shift, no desaturation, no colour cast); only the plastic look changes: softer highlights, a little AO and depth,
# painterly strokes + fine grain + gentle tone variation. The exchange starts from its R79-PF2 colourful roofs
# (sky blue / vermilion / royal purple) instead of the R79-PF3 green. Sources: art/pf4-matte/orig (pre-PF4 originals)
# and pf5/base (exchange). Output: packsrc (then run sync.py).
import cv2, numpy as np, os, sys, json, glob
R = sys.argv[1]; sys.path.insert(0, R + '/pf4'); sys.path.insert(0, R + '/tools')
from material import matte, DEFAULT
from recolor import recolor
from PIL import Image
P = dict(DEFAULT); P.update(json.load(open(R + '/pf5/matte-params-pf5.json')))
ORIG = R + '/art/pf4-matte/orig'; BASE = R + '/pf5/base'; SRC = R + '/packsrc/assets'
rows = json.load(open(R + '/art/pf4-matte/changes.json'))
files = [r[0] for r in rows]
def save(im, dst, like_bytes):
    if dst.endswith('.webp'):
        pil = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA))
        if like_bytes[12:16] == b'VP8L': pil.save(dst, 'WEBP', lossless=True, quality=100, method=4, exact=True)
        else: pil.save(dst, 'WEBP', quality=92, method=4, alpha_quality=100)
    else: cv2.imwrite(dst, im)
def work(rel):
    b = BASE + '/' + rel.replace('/', '__'); src = b if os.path.exists(b) else ORIG + '/' + rel
    like = open(ORIG + '/' + rel, 'rb').read()
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    out = matte(im, P)
    save(out, SRC + '/' + rel, like)
    return [rel, 'exchange-pf2' if src == b else 'original', len(like), os.path.getsize(SRC + '/' + rel)]
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(8) as pool: res = pool.map(work, files, chunksize=4)
    json.dump(res, open(R + '/pf5/changes-pf5.json', 'w'), ensure_ascii=False, indent=0)
    b0 = sum(r[2] for r in res); b1 = sum(r[3] for r in res)
    print('processed', len(res), 'exchange from PF2', sum(1 for r in res if r[1] == 'exchange-pf2'), 'bytes %.1f -> %.1f MB' % (b0 / 1048576, b1 / 1048576))
    # keep the unify tool's pre-edge backups for the exchange in line with the PF2 colourful roofs
    pal = json.load(open(R + '/art/exchange/palette.json'))
    def prm(lv):
        p = dict(pal[str(lv)])
        for k in ('roof_val', 'wood_lift', 'gold', 'interior'):
            if k in p: p[k] = tuple(p[k])
        return p
    for i in range(4):
        teal = cv2.imread(R + '/art/exchange/orig/placement__exchange__0%d.webp' % i, cv2.IMREAD_UNCHANGED)
        save(recolor(teal, **prm(1)), R + '/art/unify/orig/assets/placement/exchange/0%d.webp' % i, open(R + '/art/exchange/orig/placement__exchange__0%d.webp' % i, 'rb').read())
    for lv in (2, 3):
        teal = cv2.imread(R + '/art/exchange/orig/static-v20__exchange-%d.png' % lv, cv2.IMREAD_UNCHANGED)
        cv2.imwrite(R + '/art/unify/orig/assets/static-v20/exchange-%d.png' % lv, recolor(teal, **prm(lv)))
    print('unify backups updated')
