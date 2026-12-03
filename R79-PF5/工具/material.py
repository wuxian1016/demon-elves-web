# material.py: R79-PF4 building "matte painted" pass — lower saturation, tamed highlights, soft AO, and a fixed
# painterly surface texture (strokes that follow the form + fine grain + low-frequency colour mottling).
import cv2, numpy as np

def _rng_noise(h, w, seed):
    r = np.random.RandomState(seed); return r.rand(h, w).astype(np.float32)

def _fbm(h, w, seed, scales):
    out = np.zeros((h, w), np.float32); tot = 0
    for i, s in enumerate(scales):
        sh, sw = max(2, int(h / s) + 2), max(2, int(w / s) + 2)
        n = _rng_noise(sh, sw, seed + 17 * i)
        up = cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
        wgt = 1.0 / (i + 1); out += up * wgt; tot += wgt
    out /= tot; out -= out.mean(); return out / (out.std() + 1e-6)

def _orientation(lum, sigma):
    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    jxx = cv2.GaussianBlur(gx * gx, (0, 0), sigma); jyy = cv2.GaussianBlur(gy * gy, (0, 0), sigma); jxy = cv2.GaussianBlur(gx * gy, (0, 0), sigma)
    theta = 0.5 * np.arctan2(2 * jxy, jxx - jyy)            # gradient direction
    tx, ty = -np.sin(theta), np.cos(theta)                  # tangent = along iso-lines / edges
    lam1 = 0.5 * (jxx + jyy + np.sqrt((jxx - jyy) ** 2 + 4 * jxy ** 2)); lam2 = 0.5 * (jxx + jyy - np.sqrt((jxx - jyy) ** 2 + 4 * jxy ** 2))
    coh = ((lam1 - lam2) / (lam1 + lam2 + 1e-3)) ** 2
    return tx.astype(np.float32), ty.astype(np.float32), coh.astype(np.float32)

def _lic(noise, tx, ty, length):
    h, w = noise.shape; ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    acc = noise.copy(); cnt = 1.0
    for sgn in (1.0, -1.0):
        px, py = xs.copy(), ys.copy(); dx, dy = tx * sgn, ty * sgn
        for k in range(length):
            px += dx; py += dy
            acc += cv2.remap(noise, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); cnt += 1
            ndx = cv2.remap(tx, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); ndy = cv2.remap(ty, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            flip = (ndx * dx + ndy * dy) < 0; dx = np.where(flip, -ndx, ndx); dy = np.where(flip, -ndy, ndy)
    out = acc / cnt; out -= out.mean(); return out / (out.std() + 1e-6)

def smooth(q): q = np.clip(q, 0, 1); return q * q * (3 - 2 * q)

def matte(bgra, P, seed=7):
    """P: dict of parameters. returns new BGRA (alpha untouched)."""
    a = bgra[..., 3].astype(np.float32) / 255; bgr = bgra[..., :3]
    h, w = a.shape; s = max(1.0, w / P.get('ref_w', 240.0))          # texture scale follows sprite resolution
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32); H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    ink = smooth((V - 40) / 45)                                     # 0 on outlines
    # ---- colour: per-hue-band saturation/value (earthy, matte), low-sat pixels barely change
    satw = smooth((S - 45) / 70)                                    # how "coloured" a pixel is
    smul = np.ones_like(S); vmul = np.ones_like(V); hsh = np.zeros_like(H)
    for (hc, half, sm, vm, sh) in P['bands']:
        d = np.abs(((H - hc + 90) % 180) - 90); wgt = np.clip((half + 5 - d) / 5, 0, 1) * satw
        smul += (sm - 1) * wgt; vmul += (vm - 1) * wgt; hsh += sh * wgt
    S2 = S * smul; H = H + hsh
    V = V * vmul
    # midtone/shadow contrast: painted form instead of flat plastic fill
    V = V - P['shadow_deepen'] * V * smooth((130 - V) / 90) * smooth((V - 30) / 30)
    # ---- value: tame plastic highlights, slight shadow deepening (form), keep midtones
    hi = smooth((V - P['hi_knee']) / (255 - P['hi_knee']))
    V2 = V - hi * (V - P['hi_knee']) * P['hi_comp']                 # compress the top end
    gold = np.clip((9 - np.abs(((H - 24 + 90) % 180) - 90)) / 4, 0, 1) * smooth((S - 90) / 60)   # gold/yellow accents keep their colour
    S2 = S2 * (1 - P.get('hi_desat', 0.25) * hi * smooth((S - 40) / 80) * (1 - 0.85 * gold))   # specular spots lose colour too (less candy)
    S2 = S2 + (S * P.get('gold_keep', 0.95) - S2) * gold * 0.8
    lum = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    blur = cv2.GaussianBlur(lum, (0, 0), 3.0 * s)
    ao = np.clip((blur - lum) / 40, 0, 1) * 0 + np.clip((lum - blur) / 60, -1, 0) * -1   # darker than surroundings -> crevice
    V2 = V2 * (1 - P['ao'] * ao * ink)
    # ---- texture
    tx, ty, coh = _orientation(lum, 1.6 * s)
    n0 = _rng_noise(h, w, seed)
    n0 = cv2.GaussianBlur(n0, (0, 0), 0.6 * s)
    strokes = _lic(n0, tx, ty, int(round(5 * s)))
    grain = _fbm(h, w, seed + 3, [1.2 * s, 2.4 * s])
    mott = _fbm(h, w, seed + 9, [14 * s, 28 * s])
    edge = cv2.morphologyEx(((a > 0.5) & (V > 60)).astype(np.uint8), cv2.MORPH_ERODE, np.ones((3, 3), np.uint8)).astype(np.float32)
    flat = cv2.GaussianBlur(edge, (0, 0), 1.2 * s) * ink * smooth((V - 55) / 60) * (1 - 0.55 * smooth((V - 215) / 40))
    tex = (P['stroke'] * (0.35 + 0.65 * coh) * strokes + P['grain'] * grain)
    V2 = V2 * (1 + tex * flat)
    S2 = S2 * (1 + P['mott_s'] * mott * flat)
    H = H + P['mott_h'] * mott * flat
    out = cv2.cvtColor(np.dstack([np.mod(H, 180), np.clip(S2, 0, 255), np.clip(V2, 0, 255)]).astype(np.uint8), cv2.COLOR_HSV2BGR)
    # ---- unify colour temperature: a light warm-grey glaze over everything (painted, not plastic)
    if P.get('glaze'):
        gb, gg, gr, amt = P['glaze']; g = np.array([gb, gg, gr], np.float32)
        L = out.astype(np.float32).mean(axis=2, keepdims=True)
        out = (out.astype(np.float32) * (1 - amt) + (L / 128.0) * g * amt).clip(0, 255).astype(np.uint8)
    return np.dstack([out, bgra[..., 3]])

DEFAULT = dict(bands=[(4, 7, 0.88, 0.87, -0.5), (175, 6, 0.86, 0.90, 0.0), (13, 5, 0.86, 0.86, -1.2), (24, 6, 0.86, 0.95, 0.0),
                      (37, 9, 0.70, 0.90, -1.5), (55, 10, 0.72, 0.93, 0.0), (100, 14, 0.76, 0.95, 0.0), (140, 14, 0.74, 0.95, 0.0)],
               shadow_deepen=0.10, hi_knee=200, hi_comp=0.45, ao=0.12,
               stroke=0.085, grain=0.03, mott_s=0.07, mott_h=1.2, glaze=(118, 128, 140, 0.03), ref_w=240.0)
