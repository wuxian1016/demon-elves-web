# unmatte.py: refine sprite edges cut from a flat matte (GIF frames): decontaminate matte-tinted edge pixels
# (recover true colour + partial alpha) and anti-alias the 1-bit silhouette. Interior pixels are untouched.
import cv2, numpy as np
def nearest_fill(bgr, valid):
    """colour of the nearest valid pixel for every pixel (via distance transform labels)"""
    inv = (~valid).astype(np.uint8)
    d, lab = cv2.distanceTransformWithLabels(inv, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(valid)
    # map label ids to coordinates: labels are assigned to zero pixels (valid) in scan order
    order = np.zeros(lab.max() + 1, np.int64); 
    lab_valid = lab[valid]; order[lab_valid] = np.arange(len(ys))
    idx = order[lab]
    return bgr[ys[idx], xs[idx]], d
def refine(im, matte=(255, 255, 255), band=2.5, aa=True, strength=1.0):
    a0 = im[..., 3].astype(np.float32) / 255
    bgr = im[..., :3].astype(np.float32)
    solid = a0 > 0.5
    if solid.sum() < 10: return im.copy(), {}
    # distance to outside
    din = cv2.distanceTransform(solid.astype(np.uint8), cv2.DIST_L2, 3)
    interior = solid & (din > band)
    if interior.sum() < 10: interior = solid & (din > 1)
    F, _ = nearest_fill(bgr, interior)
    M = np.array(matte[::-1], np.float32)          # matte given as RGB -> BGR
    edge = solid & ~interior
    C = bgr
    num = ((M - C) * (M - F)).sum(-1); den = ((M - F) ** 2).sum(-1)
    alpha = np.clip(num / np.maximum(den, 1e-3), 0, 1)
    # only unmix where the pixel is actually pulled toward the matte (lighter/greyer than its interior colour)
    pull = np.clip((((C - F) * (M - F)).sum(-1)) / np.maximum(den, 1e-3), 0, 1)
    use = edge & (pull > 0.08) & (den > 900)
    out_a = a0.copy(); out_c = bgr.copy()
    out_a[use] = np.clip(1 - (1 - alpha[use]) * strength, 0, 1) * a0[use]
    out_c[use] = F[use]
    stats = {'edge_px': int(edge.sum()), 'unmixed_px': int(use.sum())}
    if aa:
        # anti-alias the staircase: supersample the binary silhouette, smooth, downsample by area
        k = 4
        big = cv2.resize(solid.astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_LINEAR)
        big = cv2.GaussianBlur(big, (0, 0), k * 0.55)
        cov = cv2.resize((big > 0.5).astype(np.float32), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_AREA)
        # inside pixels keep their (unmixed) alpha; boundary gets min/max with the smooth coverage
        near = cv2.dilate(solid.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        ring = near & (cv2.erode(solid.astype(np.uint8), np.ones((3, 3), np.uint8)) == 0)
        newa = np.where(ring, np.where(solid, np.minimum(out_a, np.maximum(cov, 0.35)), cov), out_a)
        Fall, _ = nearest_fill(out_c, solid)
        out_c = np.where((ring & ~solid)[..., None], Fall, out_c)
        out_a = newa
        stats['aa_ring_px'] = int(ring.sum())
    res = np.dstack([np.clip(out_c, 0, 255), np.clip(out_a * 255, 0, 255)]).astype(np.uint8)
    res[res[..., 3] == 0, :3] = 0
    return res, stats
