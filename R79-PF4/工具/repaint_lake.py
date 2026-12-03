# repaint_lake.py: R79-PF4 painterly lake — depth-graded matte water, painted ripples, cliff shadow, wet shore edge,
# matte rocky bank. Same size, same mask, same file type as the original lake image.
import cv2, numpy as np, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from material import matte, DEFAULT, _fbm, _lic, smooth
def ramp(stops, t):
    t = np.clip(t, 0, 1)[..., None]; out = np.zeros(t.shape[:2] + (3,), np.float32)
    for i in range(len(stops) - 1):
        a, ca = stops[i]; b, cb = stops[i + 1]
        w = np.clip((t[..., 0] - a) / (b - a), 0, 1)[..., None] * ((t[..., 0] >= a) & (t[..., 0] <= b))[..., None]
        out += (np.array(ca, np.float32) * (1 - w) + np.array(cb, np.float32) * w) * (w > 0) * 1.0
    # fill exact-stop gaps
    lo = t[..., 0] <= stops[0][0]; out[lo] = stops[0][1]; hi = t[..., 0] >= stops[-1][0]; out[hi] = stops[-1][1]
    return out
def repaint(img, mask_a, seed=11, P=None):
    h, w = img.shape[:2]; s = max(1.0, w / 1200.0)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32); H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    inside = mask_a > 8
    water = inside & (H >= 70) & (H <= 105) & (S > 35)
    water = cv2.morphologyEx(water.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool) & inside
    bank = inside & ~water
    # depth from shore (distance inside water), cliff shadow from the bank (cast southwards)
    dist = cv2.distanceTransform(water.astype(np.uint8), cv2.DIST_L2, 5)
    depth = smooth(dist / (150 * s))
    shift = int(26 * s); bm = np.zeros_like(bank, np.float32); bm[shift:, :] = bank[:-shift, :]
    shadow = cv2.GaussianBlur(np.maximum(bm, bank.astype(np.float32)), (0, 0), 14 * s) * water
    # colours (BGR): shallow green-teal -> mid teal -> deep slate blue ; all matte
    col = ramp([(0.0, (132, 156, 110)), (0.25, (128, 142, 86)), (0.6, (122, 124, 68)), (1.0, (116, 108, 58))], depth)
    big = _fbm(h, w, seed, [160 * s, 320 * s]); col *= (1 + 0.05 * big)[..., None]
    # sky reflection: soft diagonal light band
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); band = np.exp(-(((xx * .55 + yy) / (w * .55 + h) - .42) / .12) ** 2)
    col = col * (1 - 0.10 * band[..., None]) + np.array((200, 196, 170), np.float32) * 0.10 * band[..., None]
    # cliff shadow
    col *= (1 - 0.38 * np.clip(shadow * 1.6, 0, 1))[..., None]
    # painted brush texture (horizontal flow)
    n = np.random.RandomState(seed + 1).rand(h, w).astype(np.float32); n = cv2.GaussianBlur(n, (0, 0), 2.2 * s)
    tx = np.ones((h, w), np.float32) * 0.985; ty = (0.17 * _fbm(h, w, seed + 2, [90 * s])).astype(np.float32)
    nrm = np.sqrt(tx * tx + ty * ty); tx /= nrm; ty /= nrm
    strokes = _lic(n, tx, ty, int(9 * s))
    col *= (1 + 0.028 * strokes)[..., None]
    col *= 1.05
    # painted ripples: small wave crests (arcs) in loose rows; light crest on top, darker trough below; fewer in shadow
    R = np.random.RandomState(seed + 3); lay = np.zeros((h, w), np.float32); dark = np.zeros((h, w), np.float32)
    area = water.sum(); nrows = int(area / (9000 * s * s))
    ys, xs = np.nonzero(water & (dist > 14 * s)); nr = 0
    for k in range(nrows):
        if len(ys) == 0: break
        i = R.randint(len(ys)); y0, x0 = ys[i], xs[i]
        if shadow[y0, x0] > .45 and R.rand() < .8: continue
        for j in range(R.randint(1, 4)):
            x = x0 + (j * (22 + 16 * R.rand()) - 20) * s; y = y0 + (R.rand() - .5) * 6 * s
            yi, xi = int(min(h - 1, max(0, y))), int(min(w - 1, max(0, x)))
            if not water[yi, xi] or dist[yi, xi] < 10 * s: continue
            L = (6 + 9 * R.rand()) * s; bend = (2.2 + 2.0 * R.rand()) * s; th = max(1, int(round((1.0 + 0.9 * R.rand()) * s)))
            pts = np.array([[x + t * L, y - bend * (1 - t * t)] for t in np.linspace(-1, 1, 11)], np.int32)
            a = float(0.30 + 0.35 * R.rand() * (1 - .5 * shadow[yi, xi]))
            cv2.polylines(lay, [pts], False, a, th, cv2.LINE_AA); cv2.polylines(dark, [pts + [0, int(round(2.2 * s))]], False, a * .7, th + 1, cv2.LINE_AA); nr += 1
    lay = cv2.GaussianBlur(lay, (0, 0), .6 * s); dark = cv2.GaussianBlur(dark, (0, 0), 1.1 * s)
    col = col * (1 - 0.18 * dark[..., None]) ; col = col * (1 - 0.6 * lay[..., None]) + np.array((204, 216, 190), np.float32) * 0.6 * lay[..., None]
    # wet shore edge on open (grass) shores: thin light foam line + darker wet band just inside
    open_edge = water & (cv2.dilate((~inside).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) | False
    d_out = cv2.distanceTransform(inside.astype(np.uint8), cv2.DIST_L2, 5)
    near_bank = cv2.dilate(bank.astype(np.uint8), np.ones((int(9 * s) | 1, int(9 * s) | 1), np.uint8)) > 0
    foam = np.exp(-((d_out - 3.5 * s) / (1.6 * s)) ** 2) * water * (~near_bank)
    wet = np.exp(-((d_out - 9 * s) / (4 * s)) ** 2) * water * (~near_bank)
    col = col * (1 - 0.12 * wet[..., None]); col = col * (1 - 0.30 * foam[..., None]) + np.array((206, 222, 214), np.float32) * 0.30 * foam[..., None]
    out = img.astype(np.float32).copy()
    out[water] = col[water]
    # soft transition at the water/bank seam (avoid a hard colour cut)
    seam = cv2.GaussianBlur(water.astype(np.float32), (0, 0), 1.2 * s)
    out = out * (1 - seam[..., None] * (~water)[..., None] * 0.0) 
    # matte the bank and grass rim like the buildings
    bgra = np.dstack([np.clip(out, 0, 255).astype(np.uint8), (bank * 255).astype(np.uint8)])
    P2 = dict(DEFAULT); P2.update(P or {}); P2['ref_w'] = 240.0 * w / 1200.0 * 2.5
    mb = matte(bgra, P2)
    o8 = np.clip(out, 0, 255).astype(np.uint8); o8[bank] = mb[..., :3][bank]
    return o8, dict(water=int(water.sum()), bank=int(bank.sum()), ripples=nr)
if __name__ == '__main__':
    import json
    src, msk, dst = sys.argv[1], sys.argv[2], sys.argv[3]
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'matte-params.json')))
    img = cv2.imread(src); m = cv2.imread(msk, cv2.IMREAD_UNCHANGED); ma = m[..., 3] if m.ndim == 3 and m.shape[2] == 4 else (m if m.ndim == 2 else m[..., 0])
    out, info = repaint(img, ma, P=P)
    from PIL import Image
    Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)).save(dst, 'JPEG', quality=88, subsampling=0, optimize=True)   # baseline 4:4:4 like the originals
    print(info, os.path.getsize(src), '->', os.path.getsize(dst))
