# scan.py: per-image quality census (dimensions, alpha type, matte fringe) for every image in a tree
import cv2, numpy as np, os, sys, json, re
roots = sys.argv[1:-1]; out = sys.argv[-1]
rows = []
for root in roots:
    for dp, dn, fn in os.walk(root):
        if '/.git' in dp: continue
        for f in fn:
            if not re.search(r'\.(png|webp|jpe?g)$', f, re.I): continue
            p = os.path.join(dp, f); rel = os.path.relpath(p, root)
            im = cv2.imread(p, cv2.IMREAD_UNCHANGED)
            if im is None: rows.append({'file': rel, 'err': 'decode'}); continue
            h, w = im.shape[:2]; r = {'file': rel, 'root': root.rstrip('/').split('/')[-1], 'w': w, 'h': h}
            if im.ndim == 3 and im.shape[2] == 4:
                a = im[..., 3]; vis = a > 0; n = int(vis.sum()); r['opaque_frac'] = round(n / (w * h), 3)
                semi = int(((a > 0) & (a < 255)).sum())
                r['alpha_levels'] = int(len(np.unique(a))); r['semi_px'] = semi
                if n > 50:
                    solid = (a > 127).astype(np.uint8)
                    edge = solid.astype(bool) & (cv2.erode(solid, np.ones((3, 3), np.uint8)) == 0)
                    r['edge_px'] = int(edge.sum()); r['semi_per_edge'] = round(semi / max(1, int(edge.sum())), 2)
                    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV)
                    light = (hsv[..., 2] > 200) & (hsv[..., 1] < 45)
                    inner = solid.astype(bool) & ~edge
                    le = float((light & edge).sum()) / max(1, int(edge.sum())); li = float((light & inner).sum()) / max(1, int(inner.sum()))
                    r['fringe'] = round(le - li, 3)          # light, grey pixels over-represented on the edge
            else:
                r['alpha_levels'] = 0
            rows.append(r)
json.dump(rows, open(out, 'w'))
print(len(rows))
