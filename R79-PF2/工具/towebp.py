# towebp.py src.png dst.webp [lossy_quality]: RGBA PNG -> WebP (lossless by default, like the originals)
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA')
if len(sys.argv) > 3: im.save(sys.argv[2], 'WEBP', quality=int(sys.argv[3]), method=6, alpha_quality=100)
else: im.save(sys.argv[2], 'WEBP', lossless=True, quality=100, method=6, exact=True)
