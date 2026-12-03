# Build bag-less bat flight frames: move/<dir>/<i> with the sack removed and the lower body taken from attack/<dir>/<donor>.
import cv2, numpy as np, sys, os, json
SRC, OUT = sys.argv[1], sys.argv[2]
DEBUG = len(sys.argv) > 3
DONOR = {'front': 0, 'back': 0, 'left': 0, 'right': 0}
K3 = np.ones((3, 3), np.uint8)
def rd(p): return cv2.imread(p, cv2.IMREAD_UNCHANGED)
def cls(im):
    a = im[..., 3] > 0
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV); h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    return dict(a=a, h=h, s=s, v=v,
        white=a & (v > 165) & (s < 80) & (h <= 32),
        purple=a & (h >= 118) & (h <= 156) & (v >= 70),
        pink=a & ((h >= 157) | (h <= 3)) & (s > 40) & (v > 110),
        sack=a & (h >= 4) & (h <= 30) & (s >= 90) & (v >= 45),
        dark=a & (v < 110))
def comps(mask, minarea=20):
    n, lab, st, cen = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
    return [(i, st[i], cen[i], lab == i) for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= minarea]
def collar(c):
    keep = [m for i, st, cen, m in comps(c['white'], 60)]
    m = np.zeros_like(c['a'])
    for k in keep: m |= k
    ys, xs = np.nonzero(m)
    return m, (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())), (float(xs.mean()), float(ys.mean()))
def lower_body(c, cm, box, cen, side=False):
    """purple blobs below the collar centre line that touch the collar's lower band, plus small feet blobs right under them"""
    H, W = c['a'].shape; yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]
    x0, y0, x1, y1 = box
    below = yy > cen[1]
    body = np.zeros_like(c['a'])
    cand = comps(c['purple'] & below, 15)
    lim = (x1 - x0) * (0.75 if side else 0.3)
    main = [m for i, st, ce, m in cand if st[1] <= y1 + 8 and st[0] + st[2] >= x0 - 2 and st[0] <= x1 + 2 and abs(ce[0] - cen[0]) < lim and st[2] < (x1 - x0) * 1.35]
    for m in main: body |= m
    if body.any():
        ys, xs = np.nonzero(body); bx0, bx1, by1 = xs.min(), xs.max(), ys.max()
        for i, st, ce, m in cand:
            if st[1] >= by1 - 25 and st[1] <= by1 + 30 and bx0 - 15 <= ce[0] <= bx1 + 15 and st[4] < 900: body |= m
    return body
report = {}
dbg = []
for d in ['front', 'back', 'left', 'right']:
    A = rd(os.path.join(SRC, 'attack', d, '%d.webp' % DONOR[d])); ca = cls(A)
    acm, abox, acen = collar(ca)
    abody = lower_body(ca, acm, abox, acen, d in ('left', 'right'))
    # donor = body blobs grown to take in their ink outline and soft edge, never the collar
    grow = cv2.dilate(abody.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    dmask = grow & (ca['dark'] | ca['purple'] | abody) & ~(cv2.dilate(acm.astype(np.uint8), K3) > 0) & ~ca['pink']
    donor = A.copy(); donor[..., 3] = np.where(dmask, A[..., 3], 0)
    aw = abox[2] - abox[0]
    for i in range(4):
        M = rd(os.path.join(SRC, 'move', d, '%d.webp' % i)); H, W = M.shape[:2]; cm_ = cls(M)
        mcm, mbox, mcen = collar(cm_)
        yy = np.arange(H)[:, None]
        below = yy > mcen[1] - 2
        # sack + bow: sack-coloured blobs below the collar line, then their ink ring
        sack = np.zeros_like(cm_['a'])
        for j, st, ce, m in comps(cm_['sack'] & below, 25): sack |= m
        ring = cv2.dilate(sack.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        mbody = lower_body(cm_, mcm, mbox, mcen, d in ('left', 'right'))
        bring = cv2.dilate(mbody.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        coll = cv2.dilate(mcm.astype(np.uint8), K3) > 0
        # wing ink = dark pixels within 3 px of wing membrane; everything else inside the sack ring goes (incl. its light grey rim)
        wing = np.zeros_like(cm_['a'])
        for j, st, ce, m in comps(cm_['pink'], 60): wing |= m
        near_pink = cv2.dilate(wing.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        wing_ink = near_pink & ~cm_['purple'] & ~cm_['sack'] & (cm_['v'] < 160)
        # whole sack silhouette: every non-wing, non-collar, non-body blob below the collar that touches the sack fill
        other = cm_['a'] & ~wing & ~coll & ~cm_['purple'] & below & ~wing_ink
        n_, lab_, st_, ce_ = cv2.connectedComponentsWithStats(other.astype(np.uint8), 8)
        hit = np.unique(lab_[sack & other]); hit = hit[hit > 0]
        silhouette = np.isin(lab_, hit)
        specks = cm_['pink'] & ~wing
        clear = (specks | sack | silhouette | (ring & ~wing_ink) | mbody | (bring & cm_['dark'] & ~wing_ink)) & below & ~coll & ~wing
        keep = M.copy(); keep[..., 3] = np.where(clear, 0, M[..., 3])
        k = (mbox[2] - mbox[0]) / max(1, aw)
        T = np.float32([[k, 0, mcen[0] - k * acen[0]], [0, k, mcen[1] - k * acen[1]]])
        pad = 30; HH = H + pad
        dw = cv2.warpAffine(donor, T, (W, HH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        kp = np.zeros((HH, W, 4), np.uint8); kp[:H] = keep
        fa = kp[..., 3:4] / 255.0; ba = dw[..., 3:4] / 255.0
        oa = fa + ba * (1 - fa)
        oc = (kp[..., :3] * fa + dw[..., :3] * ba * (1 - fa)) / np.maximum(oa, 1e-6)
        out = np.dstack([np.clip(oc, 0, 255), np.clip(oa * 255, 0, 255)]).astype(np.uint8)
        # close the seam between the kept collar and the transplanted belly: transparent pixels that a 9x9 closing fills,
        # limited to a band around the collar's lower edge, are painted from their neighbours (Telea inpaint)
        al = (out[..., 3] > 0).astype(np.uint8)
        closed = cv2.morphologyEx(al, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
        band = np.zeros_like(closed); x0_, y0_, x1_, y1_ = mbox
        band[max(0, int(mcen[1]) - 4):min(HH, y1_ + 14), max(0, x0_ - 6):min(W, x1_ + 7)] = True
        gap = closed & (al == 0) & band
        if gap.any():
            fill = cv2.inpaint(out[..., :3], gap.astype(np.uint8), 4, cv2.INPAINT_TELEA)
            out[gap, :3] = fill[gap]; out[gap, 3] = 255
        report_gap = int(gap.sum())
        ys = np.nonzero(out[..., 3].max(1))[0]; out = out[:ys.max() + 1]
        if out.shape[0] < H: out = np.vstack([out, np.zeros((H - out.shape[0], W, 4), np.uint8)])
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
        cv2.imwrite(os.path.join(OUT, d, '%d.png' % i), out)
        report['%s/%d' % (d, i)] = {'scale': round(k, 3), 'collar_move': list(mbox), 'collar_donor': list(abox), 'cleared_px': int(clear.sum()), 'seam_px': report_gap, 'sack_px': int(sack.sum()), 'size': [int(out.shape[1]), int(out.shape[0])]}
        if DEBUG:
            vis = cv2.cvtColor(M[..., :3], cv2.COLOR_BGR2BGRA).copy(); vis[..., 3] = 255
            vis[clear] = (0, 0, 255, 255); vis[mcm] = (255, 200, 0, 255)
            cv2.imwrite(os.path.join(OUT, d, 'dbg-%d.png' % i), vis)
    if DEBUG:
        vis = A.copy(); vis[..., 3] = 255; vis[dmask] = (0, 255, 0, 255); vis[acm] = (255, 200, 0, 255)
        cv2.imwrite(os.path.join(OUT, d, 'dbg-donor.png'), vis)
json.dump(report, open(os.path.join(OUT, 'report.json'), 'w'), indent=1)
print({k: (v['scale'], v['sack_px'], v['cleared_px']) for k, v in report.items()})
