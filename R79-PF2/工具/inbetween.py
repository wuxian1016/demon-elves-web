# inbetween.py: motion-compensated in-between frames for sprite sequences (bidirectional DIS optical flow,
# premultiplied RGBA, occlusion-aware blend). Frames are first registered on a common canvas by their anchors.
import cv2, numpy as np
def to_canvas(frames, anchors, pad=8):
    """frames: list RGBA; anchors: (x,y) in each frame. Returns canvases and the common anchor."""
    L = max(a[0] for a in anchors); T = max(a[1] for a in anchors)
    R = max(f.shape[1] - a[0] for f, a in zip(frames, anchors)); B = max(f.shape[0] - a[1] for f, a in zip(frames, anchors))
    W = int(np.ceil(L + R)) + 2 * pad; H = int(np.ceil(T + B)) + 2 * pad
    cx, cy = L + pad, T + pad
    out = []
    for f, a in zip(frames, anchors):
        M = np.float32([[1, 0, cx - a[0]], [0, 1, cy - a[1]]])
        out.append(cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0)))
    return out, (cx, cy)
def _gray(im):
    a = im[..., 3:4] / 255.0
    g = (im[..., :3] * a + 128 * (1 - a)).astype(np.uint8)
    return cv2.cvtColor(g, cv2.COLOR_BGR2GRAY)
_dis = None
def flow(a, b):
    global _dis
    if _dis is None:
        _dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        _dis.setFinestScale(0); _dis.setPatchSize(8); _dis.setPatchStride(3)
        _dis.setVariationalRefinementIterations(10); _dis.setGradientDescentIterations(25)
    return _dis.calc(_gray(a), _gray(b), None)
def warp(im, fl):
    H, W = im.shape[:2]; gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    return cv2.remap(im, gx + fl[..., 0], gy + fl[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
def premul(im):
    a = im[..., 3:4].astype(np.float32) / 255; return np.dstack([im[..., :3].astype(np.float32) * a, a * 255])
def unpremul(pm):
    a = np.clip(pm[..., 3:4], 0, 255) / 255; c = pm[..., :3] / np.maximum(a, 1e-4)
    out = np.dstack([np.clip(c, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8); out[out[..., 3] == 0, :3] = 0; return out
def mid(a, b, t=0.5, hold_y=None, blend=20, dissolve=None, max_pose_change=None):
    fab = flow(a, b); fba = flow(b, a)
    A = premul(a); B = premul(b)
    wa = warp(A, -t * fab); wb = warp(B, -(1 - t) * fba)
    # consistency: forward-backward error -> trust the warped frame that is consistent
    eab = np.linalg.norm(fab + warp(fba, fab), axis=-1); eba = np.linalg.norm(fba + warp(fab, fba), axis=-1)
    ca = np.exp(-warp(eab.astype(np.float32), -t * fab) / 2.0)
    cb = np.exp(-warp(eba.astype(np.float32), -(1 - t) * fba) / 2.0)
    wA = (1 - t) * (ca + 0.05); wB = t * (cb + 0.05)
    s = wA + wB
    pm = (wa * wA[..., None] + wb * wB[..., None]) / s[..., None]
    aa, ab = wa[..., 3] / 255, wb[..., 3] / 255
    # solidify: where only one warped frame covers a pixel, take it whole (no half-transparent ghosts)
    one_a = (aa > 0.6) & (ab < 0.35); one_b = (ab > 0.6) & (aa < 0.35)
    pm = np.where(one_a[..., None], wa, pm); pm = np.where(one_b[..., None], wb, pm)
    # hold: where neither direction of the flow is trustworthy, keep the nearer key frame unwarped
    near = A if t <= 0.5 else B
    conf = np.maximum(ca, cb) * np.maximum(aa, ab) + (1 - np.maximum(aa, ab)) * np.maximum(near[..., 3] / 255, 0) * 0
    unsure = cv2.GaussianBlur(((np.maximum(ca, cb) < 0.45) & ((aa > 0.05) | (ab > 0.05) | (near[..., 3] > 12))).astype(np.float32), (0, 0), 2.0)
    hold = np.clip(unsure * 1.6, 0, 1)
    if hold_y is not None:
        yy = np.arange(a.shape[0], dtype=np.float32)[:, None]
        band = np.clip((yy - (hold_y - blend)) / blend, 0, 1) * np.ones((1, a.shape[1]), np.float32)
        hold = np.maximum(hold, band)
    pm = pm * (1 - hold[..., None]) + near * hold[..., None]
    if max_pose_change is not None:
        # big pose jump (e.g. head drops into the breath pose): a warped body would double up, so keep the nearer key's body
        outside = 1 - (dissolve if dissolve is not None else 0)
        sa, sb = (A[..., 3] > 128), (B[..., 3] > 128)
        change = ((sa ^ sb) * outside).sum() / max(1, ((sa | sb) * outside).sum())
        if change > max_pose_change:
            pm = near.copy() * (1 - (dissolve[..., None] if dissolve is not None else 0)) + pm * (dissolve[..., None] if dissolve is not None else 0)
    if dissolve is not None:
        # amorphous effects (breath fire): cross-dissolve the two keys instead of warping their texture
        aA, aB = A[..., 3] / 255, B[..., 3] / 255
        wa_, wb_ = aA * (1 - t), aB * t
        col = (A[..., :3] * (1 - t) + B[..., :3] * t) / np.maximum(wa_ + wb_, 1e-4)[..., None]   # premul -> colour
        al = np.maximum(aA, aB) * 0.85 + (aA * (1 - t) + aB * t) * 0.15
        dz = np.dstack([col * al[..., None], al * 255])
        pm = pm * (1 - dissolve[..., None]) + dz * dissolve[..., None]
    return unpremul(pm)
def crop_to_content(im, anchor, pad=2):
    ys, xs = np.nonzero(im[..., 3] > 0)
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(im.shape[0], ys.max() + 1 + pad), max(0, xs.min() - pad), min(im.shape[1], xs.max() + 1 + pad)
    return im[y0:y1, x0:x1].copy(), (anchor[0] - x0, anchor[1] - y0)
