# usage: ondark.py out.png scale bg(hex) file [crop x,y,w,h]
import sys, cv2, numpy as np
out, sc, bg, f = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
im = cv2.imread(f, cv2.IMREAD_UNCHANGED)
if im.shape[2] == 3: im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
if len(sys.argv) > 5:
    x, y, w, h = map(int, sys.argv[5].split(',')); im = im[y:y+h, x:x+w]
b = tuple(int(bg[i:i+2], 16) for i in (4, 2, 0))
a = im[..., 3:4] / 255.0
comp = (im[..., :3] * a + np.array(b) * (1 - a)).astype(np.uint8)
comp = cv2.resize(comp, None, fx=sc, fy=sc, interpolation=cv2.INTER_NEAREST)
cv2.imwrite(out, comp)
