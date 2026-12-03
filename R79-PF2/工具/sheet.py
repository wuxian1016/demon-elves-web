# usage: sheet.py out.png cell_px cols file...  -> tiles images (alpha over checker), labels with index + size
import sys, cv2, numpy as np, os
out, cell, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); files = sys.argv[4:]
rows = (len(files) + cols - 1) // cols
H = cell + 16
canvas = np.zeros((rows * H, cols * cell, 3), np.uint8)
yy, xx = np.mgrid[0:cell, 0:cell]
checker = np.where(((yy // 8 + xx // 8) % 2)[..., None] == 0, 200, 150).astype(np.uint8).repeat(3, 2)
for i, f in enumerate(files):
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    r, c = divmod(i, cols); y0, x0 = r * H, c * cell
    canvas[y0:y0 + cell, x0:x0 + cell] = checker
    if im is None: continue
    if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGRA)
    if im.shape[2] == 3: im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    h, w = im.shape[:2]; s = min(cell / w, cell / h)
    nw, nh = max(1, int(w * s)), max(1, int(h * s))
    rs = cv2.resize(im, (nw, nh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_NEAREST)
    a = rs[..., 3:4] / 255.0
    oy, ox = y0 + (cell - nh) // 2, x0 + (cell - nw) // 2
    region = canvas[oy:oy + nh, ox:ox + nw].astype(float)
    canvas[oy:oy + nh, ox:ox + nw] = (rs[..., :3] * a + region * (1 - a)).astype(np.uint8)
    cv2.putText(canvas, '%d %s %dx%d' % (i, os.path.basename(f)[:14], w, h), (x0 + 2, y0 + cell + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.33, (255, 255, 255), 1)
cv2.imwrite(out, canvas)
