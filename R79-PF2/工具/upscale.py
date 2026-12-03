# upscale.py: edge-preserving enlargement for cartoon sprites (premultiplied, alpha-aware)
import cv2, numpy as np
def up(im, k):
    a = im[..., 3:4].astype(np.float32) / 255
    pm = im[..., :3].astype(np.float32) * a                       # premultiply: no dark halos from transparent pixels
    W, H = int(round(im.shape[1] * k)), int(round(im.shape[0] * k))
    pmu = cv2.resize(pm, (W, H), interpolation=cv2.INTER_LANCZOS4)
    au = np.clip(cv2.resize(a, (W, H), interpolation=cv2.INTER_LANCZOS4), 0, 1)
    col = pmu / np.maximum(au[..., None], 1e-3)
    col = np.where(au[..., None] > 0.003, col, 0)
    col = np.clip(col, 0, 255).astype(np.uint8)
    # flatten GIF dithering / ringing inside colour regions, keep edges
    col = cv2.bilateralFilter(col, 5, 18, 3)
    # crisp edges: unsharp on luminance only
    lab = cv2.cvtColor(col, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]; blur = cv2.GaussianBlur(L, (0, 0), 1.1 * k / 2)
    lab[..., 0] = np.clip(L + 0.85 * (L - blur), 0, 255)
    col = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)
    # alpha: smooth, then gently sharpen the transition so edges stay crisp
    ab = cv2.GaussianBlur(au, (0, 0), 0.6)
    au = np.clip((au - 0.5) * 1.25 + 0.5, 0, 1) * 0.6 + ab * 0.4
    out = np.dstack([col, np.clip(au * 255, 0, 255).astype(np.uint8)])
    out[out[..., 3] == 0, :3] = 0
    return out
