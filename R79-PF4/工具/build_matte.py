# build_matte.py <r79 root>: R79-PF4 matte painted material pass over every building sprite in packsrc (backups kept)
import cv2, numpy as np, os, sys, glob, json, shutil, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from material import matte, DEFAULT
from PIL import Image
R = sys.argv[1]; SRC = R + '/packsrc/assets'; BAK = R + '/art/pf4-matte/orig'
P = dict(DEFAULT); P.update(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'matte-params.json'))))
INCLUDE = ['r43-approved-nondefense', 'r43-approved-walls', 'static-v20', 'static-staged', 'buildings', 'placement', 'approved-base-r6', 'base-L1-r14', 'flags',
           'cannon-l1', 'cannon-higher', 'cannon-overlap', 'cannon-overlap-combined', 'mana-placement-repaired', 'aa-higher', 'arrow-higher', 'arrow-aa-l1']
EXTRA = ['magic-net-l1/mana-rest.webp']
SKIP = re.compile(r'(^arrow-aa-l1/effect-)')
def listing():
    out = []
    for d in INCLUDE:
        for p in glob.glob(f'{SRC}/{d}/**/*', recursive=True):
            if re.search(r'\.(png|webp)$', p): 
                rel = os.path.relpath(p, SRC)
                if not SKIP.search(rel): out.append(rel)
    return sorted(set(out + EXTRA))
def save(im, dst, like_bytes):
    if dst.endswith('.webp'):
        pil = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA))
        if like_bytes[12:16] == b'VP8L': pil.save(dst, 'WEBP', lossless=True, quality=100, method=4, exact=True)
        else: pil.save(dst, 'WEBP', quality=92, method=4, alpha_quality=100)
    else: cv2.imwrite(dst, im)
def work(rel):
    src = f'{SRC}/{rel}'; bak = f'{BAK}/{rel}'
    if not os.path.exists(bak): os.makedirs(os.path.dirname(bak), exist_ok=True); shutil.copy2(src, bak)
    like = open(bak, 'rb').read()
    im = cv2.imread(bak, cv2.IMREAD_UNCHANGED)
    if im is None or im.ndim < 3 or im.shape[2] < 4: return [rel, 'skip-noalpha', len(like), len(like)]
    out = matte(im, P)
    save(out, src, like)
    return [rel, 'ok', len(like), os.path.getsize(src)]
if __name__ == '__main__':
    from multiprocessing import Pool
    L = listing(); print('files', len(L), flush=True)
    with Pool(8) as pool: rows = pool.map(work, L, chunksize=4)
    json.dump(rows, open(R + '/art/pf4-matte/changes.json', 'w'), ensure_ascii=False, indent=0)
    ok = [r for r in rows if r[1] == 'ok']; b0 = sum(r[2] for r in ok); b1 = sum(r[3] for r in ok)
    print('processed', len(ok), 'skipped', len(rows) - len(ok), 'bytes %.1f MB -> %.1f MB' % (b0 / 1048576, b1 / 1048576))
