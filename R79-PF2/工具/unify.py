# unify.py: one edge/resolution standard for every painted sprite.
#  - 1-bit (GIF-cut) or matte-fringed sprites: decontaminate the matte and anti-alias the silhouette (tools/unmatte.py)
#  - sprite families below 2 px per world unit: edge-preserving enlargement (tools/upscale.py); their manifests scale with them
import cv2, numpy as np, os, sys, json, re, shutil, subprocess, glob, csv
sys.path.insert(0, os.path.dirname(__file__)); from unmatte import refine; from upscale import up
ROOT = sys.argv[1]; SRC = os.path.join(ROOT, 'packsrc'); WEB = os.path.join(ROOT, 'web'); ORIG = os.path.join(ROOT, 'art/unify/orig')
EXCLUDE = re.compile(r'^assets/(r79pf2-dragon|seats|tower-actions|recovered-r2/dragon-side|recovered-r3)/')
UPSCALE = {r'^assets/recovered-v36-stone/': 1.65, r'^assets/recovered-r2/mammoth/': 1.2}
matte = {}
mn = json.load(open(os.path.join(WEB, 'recovered-minions-r2.json')))
for role, states in mn['roles'].items():
    for st, dirs in states.items():
        for d, seq in dirs.items():
            for z in seq:
                if 'sourceMatte' in z: matte[z['file']] = tuple(z['sourceMatte'])
def metrics(im):
    if im.ndim < 3 or im.shape[2] < 4: return {}
    a = im[..., 3]; solid = (a > 127).astype(np.uint8)
    edge = solid.astype(bool) & (cv2.erode(solid, np.ones((3, 3), np.uint8)) == 0)
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV); light = (hsv[..., 2] > 200) & (hsv[..., 1] < 45)
    inner = solid.astype(bool) & ~edge
    fr = float((light & edge).sum()) / max(1, int(edge.sum())) - float((light & inner).sum()) / max(1, int(inner.sum()))
    return {'levels': int(len(np.unique(a))), 'semi': int(((a > 0) & (a < 255)).sum()), 'edge': int(edge.sum()), 'fringe': round(fr, 3)}
from PIL import Image
def save(im, dst, like):
    if dst.endswith('.webp'):
        lossless = open(like, 'rb').read()[12:16] == b'VP8L'
        pil = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA))
        if lossless: pil.save(dst, 'WEBP', lossless=True, quality=100, method=4, exact=True)
        else: pil.save(dst, 'WEBP', quality=92, method=4, alpha_quality=100)
    else: cv2.imwrite(dst, im)
files = []
for p in glob.glob(os.path.join(SRC, 'assets', '**', '*'), recursive=True):
    if re.search(r'\.(png|webp)$', p): files.append(os.path.relpath(p, SRC))
for p in glob.glob(os.path.join(WEB, 'assets', 'tank-current', '**', '*'), recursive=True):
    if re.search(r'\.(png|webp)$', p): files.append('WEB:' + os.path.relpath(p, WEB))
def work(rel):
    web = rel.startswith('WEB:'); rel2 = rel[4:] if web else rel
    if EXCLUDE.search(rel2): return None
    path = os.path.join(WEB if web else SRC, rel2)
    bak = os.path.join(ORIG, rel2)
    src = bak if os.path.exists(bak) else path
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    if im is None or im.ndim < 3 or im.shape[2] < 4: return None
    m0 = metrics(im)
    k = next((v for pat, v in UPSCALE.items() if re.search(pat, rel2)), None)
    need_edge = m0.get('levels', 0) <= 2 or (m0.get('fringe', 0) > 0.15 and m0.get('semi', 0) < m0.get('edge', 1))
    if not need_edge and not k: return None
    if not os.path.exists(bak): os.makedirs(os.path.dirname(bak), exist_ok=True); shutil.copy(path, bak)
    out = im
    if need_edge: out, _ = refine(out, matte=matte.get(rel2, (255, 255, 255)))
    if k: out = up(out, k)
    save(out, path, bak)
    m1 = metrics(out)
    return [rel2, im.shape[1], im.shape[0], out.shape[1], out.shape[0], m0.get('levels'), m1.get('levels'), m0.get('fringe'), m1.get('fringe'), 'edge' if need_edge else '', k or '']
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(8) as pool: rows = [r for r in pool.map(work, sorted(files), chunksize=4) if r]
    done = len(rows)
    with open(os.path.join(ROOT, 'art/unify/changes.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['file', 'w0', 'h0', 'w1', 'h1', 'alpha_levels_before', 'alpha_levels_after', 'fringe_before', 'fringe_after', 'edge_refined', 'upscale'])
        w.writerows(rows)
    print('processed', done)
