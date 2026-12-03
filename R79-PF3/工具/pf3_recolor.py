# pf3_recolor.py: exchange palette remap onto the town's own roof ramps (sampled from in-game buildings)
import cv2, numpy as np, json, sys, os
_d = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.environ.get('TOOLS', _d), _d, os.path.join(_d, '..', 'tools')]
from recolor import recolor, hue_w

def ramp_from(path, hlo, hhi, smin, vmin, ymax):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV); h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    yy = np.arange(im.shape[0])[:, None] / im.shape[0]
    hm = ((h >= hlo) & (h <= hhi)) if hlo <= hhi else ((h >= hlo) | (h <= hhi))
    m = hm & (s >= smin) & (v >= vmin) & (im[..., 3] > 250) & (yy < ymax)
    lab = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2LAB).astype(np.float32)[m]
    o = np.argsort(lab[:, 0]); lab = lab[o]; n = len(lab)
    lut = np.array([np.median(lab[int(n*i/64):max(int(n*i/64)+1, int(n*(i+1)/64))], axis=0) for i in range(64)])
    lut[:, 0] = np.maximum.accumulate(lut[:, 0])
    k = np.array([1, 2, 3, 2, 1], np.float32); k /= k.sum()
    for c in (1, 2):
        p = np.pad(lut[:, c], 2, mode='edge'); lut[:, c] = np.convolve(p, k, 'valid')
    return lut   # 64 x (L, a, b) in OpenCV 8-bit Lab, sorted by L

def remap_region(src_bgr, out_bgr, w, lut, lift=0.0, ink_keep=True):
    """Map pixels weighted by w (0..1) onto lut by luminance percentile inside the region."""
    lab_s = cv2.cvtColor(src_bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    Ls = lab_s[..., 0]
    sel = w > 0.35
    vals = np.sort(Ls[sel])
    if len(vals) < 20: return out_bgr
    pct = np.searchsorted(vals, Ls) / len(vals)                      # 0..1 percentile within region
    idx = np.clip(pct * 63, 0, 63); i0 = np.floor(idx).astype(int); i1 = np.minimum(i0 + 1, 63); t = (idx - i0)[..., None]
    tgt = lut[i0] * (1 - t) + lut[i1] * t                            # H x W x 3 Lab
    tgt[..., 0] = np.clip(tgt[..., 0] + lift, 0, 255)
    if ink_keep:
        # outlines: keep the source's darkness (never lighter than source on ink pixels)
        inkw = np.clip((70 - Ls) / 40, 0, 1)
        tgt[..., 0] = tgt[..., 0] * (1 - inkw) + np.minimum(tgt[..., 0], Ls * 1.15) * inkw
    tb = cv2.cvtColor(np.clip(tgt, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    ww = w[..., None]
    return out_bgr * (1 - ww) + tb * ww

def build(orig, pal, ramps):
    """orig BGRA; pal: dict with base recolor params + roof ramp name + cream target."""
    base = dict(pal['base'])
    base['roof_hue'] = 85; base['roof_sat'] = 1.0; base['roof_val'] = (1.0, 0)   # no hue rotation; roof replaced below
    out = recolor(orig, **base)
    src = orig[..., :3]
    hsv = cv2.cvtColor(src, cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    roof = hue_w(h, 85, 18) * np.clip((s - base.get('roof_min_s', 35)) / 25, 0, 1)
    if pal.get('roof_override') is not None: roof = pal['roof_override']
    o = out[..., :3].astype(np.float32)
    o = remap_region(src, o, roof, ramps[pal['roof']], lift=pal.get('roof_lift', 0))
    # warm neutral stone / white stripes toward the town's cream stone (hue ~19, a little more saturation)
    if pal.get('stone_warm'):
        hue_t, s_add, amt = pal['stone_warm']
        o8 = np.clip(o, 0, 255).astype(np.uint8)
        hs = cv2.cvtColor(o8, cv2.COLOR_BGR2HSV).astype(np.float32)
        H, S, V = hs[..., 0], hs[..., 1], hs[..., 2]
        w = np.clip((80 - s) / 30, 0, 1) * np.clip((v - 110) / 40, 0, 1) * (1 - roof) * amt
        dh = ((hue_t - H + 90) % 180) - 90
        H = H + dh * np.clip(w * 1.4, 0, 1)
        S = S + s_add * w * np.clip(V / 255, 0, 1)
        hs = np.dstack([np.mod(H, 180), np.clip(S, 0, 255), V]).astype(np.uint8)
        o = cv2.cvtColor(hs, cv2.COLOR_HSV2BGR).astype(np.float32)
    return np.dstack([np.clip(o, 0, 255).astype(np.uint8), orig[..., 3]])

if __name__ == '__main__':
    pass
