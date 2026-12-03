# port of the runtime midtone lift in approved-nondefense-r43.js (what PF2 actually showed in game)
import numpy as np
def smooth(q): q = np.clip(q, 0, 1); return q * q * (3 - 2 * q)
def lift(bgra, level):
    im = bgra.astype(np.float64).copy(); h, w = im.shape[:2]; a = im[..., 3]
    amp = {1: 24, 2: 16, 3: 20}[level]
    floor = np.full(w, -1)
    op = a >= 160
    for x in range(w):
        ys = np.nonzero(op[:, x])[0]
        if len(ys): floor[x] = ys.max()
    b, g, r = im[..., 0], im[..., 1], im[..., 2]
    Y = np.arange(h)[:, None] / h * np.ones((1, w)); yidx = np.arange(h)[:, None] * np.ones((1, w))
    ground = smooth((0.93 - Y) / 0.066)
    skip = (a < 234) | ((Y >= 0.72) & (((g >= r * 1.10) & (g >= b * 1.18)) | ((floor[None, :] - yidx) <= 11))) | (Y >= 0.93)
    l = 0.2126 * r + 0.7152 * g + 0.0722 * b; hi = np.maximum(np.maximum(r, g), b)
    lf = amp * smooth((l - 37) / 45) * smooth((229 - hi) / 71) * ground
    lf[skip] = 0; lf[lf <= 0] = 0
    f = 1 + lf / np.maximum(l, 1)
    out = im.copy()
    for c in range(3): out[..., c] = np.clip(np.round(im[..., c] * f), 0, 255)
    return out.astype(np.uint8)
