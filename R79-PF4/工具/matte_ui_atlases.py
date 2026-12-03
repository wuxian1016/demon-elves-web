# matte_ui_atlases.py <r79 root>: matte pass on the UI atlases (gold crest/flourish/diamond, dock icons, home buttons)
import cv2, numpy as np, os, sys, json, shutil, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from material import matte, DEFAULT
from PIL import Image
R = sys.argv[1]; W = R + '/web/game/art163'; PS = R + '/packsrc/game/art163'; BAK = R + '/art/pf4-ui/orig'
P = dict(DEFAULT); P.update(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'matte-params.json'))))
P.update(stroke=0.0, grain=0.0, mott_s=0.0, mott_h=0.0)   # icons/UI parts: colour-only matte (texture is invisible at icon size and bloats the files)
def backup(p):
    b = os.path.join(BAK, os.path.basename(p))
    if not os.path.exists(b): shutil.copy2(p, b)
    return b
def rgba_from(path):
    data = open(path, 'rb').read(); im = Image.open(io.BytesIO(data)).convert('RGBA')
    return cv2.cvtColor(np.array(im), cv2.COLOR_RGBA2BGRA)
def save_webp(bgra, path):
    Image.fromarray(cv2.cvtColor(bgra, cv2.COLOR_BGRA2RGBA)).save(path, 'WEBP', lossless=True, quality=100, method=4, exact=True)
out = {}
# ui524: png + webp + webp.bin (runtime reads the .webp.bin)
src = rgba_from(backup(W + '/ui524.png')); new = matte(src, P, seed=21)
cv2.imwrite(W + '/ui524.png', new); save_webp(new, W + '/ui524.webp'); backup(W + '/ui524.webp'); backup(W + '/ui524.webp.bin'); save_webp(new, W + '/ui524.webp.bin')
out['ui524'] = [os.path.getsize(W + '/ui524.webp.bin')]
# skills512: png (palette) + png.webp.bin (packed in a tail pack: packsrc copy too)
src = rgba_from(backup(W + '/skills512.png')); backup(W + '/skills512.png.webp.bin'); new = matte(src, P, seed=23)
Image.fromarray(cv2.cvtColor(new, cv2.COLOR_BGRA2RGBA)).save(W + '/skills512.png', optimize=True)
save_webp(new, W + '/skills512.png.webp.bin'); shutil.copy2(W + '/skills512.png.webp.bin', PS + '/skills512.png.webp.bin')
out['skills512'] = [os.path.getsize(W + '/skills512.png'), os.path.getsize(W + '/skills512.png.webp.bin')]
# home-design-v459.jpg (start buttons + jewel)
im = cv2.imread(backup(W + '/home-design-v459.jpg')); new = matte(np.dstack([im, np.full(im.shape[:2], 255, np.uint8)]), P, seed=25)
Image.fromarray(cv2.cvtColor(new[..., :3], cv2.COLOR_BGR2RGB)).save(W + '/home-design-v459.jpg', quality=92, subsampling=0)
out['home-design'] = [os.path.getsize(W + '/home-design-v459.jpg')]
print(out)
