# Build the R79-PF2 dragon: clean flame/matte edges, lift side & back-breath resolution to the front/back level,
# and double every action from 6 to 11-12 cels with motion-compensated in-betweens (feet held from the key).
import cv2, numpy as np, sys, json, os, subprocess
sys.path.insert(0, os.path.dirname(__file__)); from unmatte import refine; from upscale import up; import inbetween as IB
ROOT = sys.argv[1]; OUT = 'assets/r79pf2-dragon'
side = json.load(open(os.path.join(ROOT, 'art/dragon/side-r2.orig.json')))
fb = json.load(open(os.path.join(ROOT, 'art/dragon/frontback-r3.orig.json')))
def save(im, rel):
    p = os.path.join(ROOT, 'packsrc', rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = '/tmp/dragon_%d.png' % os.getpid(); cv2.imwrite(tmp, im)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'towebp.py'), tmp, p], check=True)
def build(seq, k, cyclic, name, height_key, fire=None):
    frames, anchors = [], []
    for z in seq:
        im = cv2.imread(os.path.join(ROOT, 'packsrc', z['file']), cv2.IMREAD_UNCHANGED)
        r, _ = refine(im)
        u = up(r, k) if abs(k - 1) > 1e-3 else r
        frames.append(u); anchors.append((z['anchor'][0] * k, z['anchor'][1] * k))
    cv, anc = IB.to_canvas(frames, anchors)
    ref = seq[0][height_key] * k
    hy = anc[1] - 0.14 * ref
    n = len(cv); out = []
    dz = None
    if fire:
        ys, xs = np.nonzero(cv[0][..., 3] > 0); H, W = cv[0].shape[:2]
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        if fire == 'left': dz = np.clip((xs.min() + 14 - xx) / 14, 0, 1)
        if fire == 'up': dz = np.clip((ys.min() + 18 - yy) / 18, 0, 1)
    for i in range(n):
        out.append(cv[i])
        if cyclic or i < n - 1: out.append(IB.mid(cv[i], cv[(i + 1) % n], hold_y=hy, dissolve=dz, max_pose_change=None if cyclic else 0.08))
    entries = []
    for j, im in enumerate(out):
        c, a = IB.crop_to_content(im, anc)
        rel = '%s/%s/%02d.webp' % (OUT, name, j); save(c, rel)
        e = {'file': rel, 'anchor': [round(a[0], 2), round(a[1], 2)], height_key: round(ref, 2), 'size': [int(c.shape[1]), int(c.shape[0])], 'r79pf2': 'key %d' % (j // 2) if j % 2 == 0 else 'in-between %d-%d' % (j // 2, (j // 2 + 1) % n)}
        entries.append(e)
    return entries
log = {}
side['move'] = build(side['move'], 1.75, True, 'side-move', 'height'); log['side-move'] = len(side['move'])
side['attack'] = build(side['attack'], 2.0, False, 'side-attack', 'height', fire='left'); log['side-attack'] = len(side['attack'])
side['r79pf2'] = 'Edges unmatted and anti-aliased, x1.75 (move) / x2 (attack) edge-preserving enlargement, 6 -> 12/11 cels with motion-compensated in-betweens; first cel of each action is the original key.'
for v, ks in (('front', {'move': 1.0, 'attack': 1.0}), ('back', {'move': 1.0, 'attack': 1.8})):
    for st in ('move', 'attack'):
        fb['views'][v][st] = build(fb['views'][v][st], ks[st], st == 'move', '%s-%s' % (v, st), 'bodyReferenceHeight', fire='up' if (v, st) == ('back', 'attack') else None); log['%s-%s' % (v, st)] = len(fb['views'][v][st])
fb['r79pf2'] = side['r79pf2']
json.dump(side, open(os.path.join(ROOT, 'web/recovered-dragon-side-r2.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(fb, open(os.path.join(ROOT, 'web/recovered-dragon-frontback-r3.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(log)
