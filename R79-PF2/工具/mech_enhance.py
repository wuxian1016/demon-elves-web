# Ghost robot "more gorgeous" material pass: polished gold trim, richer purple armour, glowing cyan parts.
# Pixel-wise per frame (no geometry change), so every animation frame keeps its pose and timing.
import cv2, numpy as np
def hue_w(h, c, half, soft=5):
    d = np.abs(((h - c + 90) % 180) - 90); return np.clip((half + soft - d) / soft, 0, 1)
def gmap(L, stops):
    # stops: list of (pos, (b,g,r)); L in 0..1
    out = np.zeros(L.shape + (3,), np.float32)
    ps = [p for p, _ in stops]; cs = [np.array(c, np.float32) for _, c in stops]
    for i in range(len(stops) - 1):
        t = np.clip((L - ps[i]) / (ps[i + 1] - ps[i]), 0, 1)
        m = (L >= ps[i]) & (L <= ps[i + 1]) if i < len(stops) - 2 else (L >= ps[i])
        seg = cs[i] + (cs[i + 1] - cs[i]) * t[..., None]
        out = np.where(m[..., None], seg, out)
    out = np.where((L < ps[0])[..., None], cs[0], out)
    return out
GOLD = [(0.0, (10, 50, 110)), (0.38, (22, 112, 200)), (0.6, (48, 172, 242)), (0.78, (120, 222, 255)), (0.92, (205, 246, 255)), (1.0, (245, 254, 255))]
PURP = [(0.0, (70, 22, 48)), (0.35, (150, 52, 118)), (0.62, (205, 104, 172)), (0.85, (240, 170, 222)), (1.0, (255, 225, 248))]
def enhance(im):
    a = im[..., 3].astype(np.float32) / 255
    bgr = im[..., :3].astype(np.float32)
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    L = (0.114 * bgr[..., 0] + 0.587 * bgr[..., 1] + 0.299 * bgr[..., 2]) / 255
    ink = np.clip((v - 55) / 35, 0, 1)
    gold = hue_w(h, 18, 11) * np.clip((s - 80) / 30, 0, 1) * np.clip((v - 100) / 30, 0, 1)
    purp = hue_w(h, 145, 20) * np.clip((s - 30) / 25, 0, 1) * ink
    cyan = hue_w(h, 88, 12) * np.clip((s - 60) / 30, 0, 1) * np.clip((v - 110) / 30, 0, 1)
    # gold: gradient map + top rim light
    g = gmap(np.clip((L - 0.25) / 0.7, 0, 1) ** 1.15, GOLD)
    up = np.roll(gold > 0.5, 2, axis=0); rim = ((gold > 0.5) & ~up).astype(np.float32)
    rim = cv2.GaussianBlur(rim, (0, 0), 0.8)
    g = g + rim[..., None] * np.array([70, 70, 60], np.float32)
    out = bgr + (g - bgr) * (0.9 * gold)[..., None]
    # purple: richer royal gradient (keeps the pattern through luminance)
    yy = np.linspace(1.08, 0.9, im.shape[0], dtype=np.float32)[:, None]
    p = gmap(np.clip(L * yy * 1.05, 0, 1), PURP)
    out = out + (p - out) * (0.6 * purp)[..., None]
    # lantern: warm inner light
    lamp = hue_w(h, 26, 6) * np.clip((v - 200) / 30, 0, 1) * np.clip((s - 90) / 30, 0, 1)
    lg = cv2.GaussianBlur((lamp * a).astype(np.float32), (0, 0), 2.6) * 1.2
    out = out + (255 - out) * (np.clip(lg, 0, 1) * 0.35)[..., None] * (np.array([140, 220, 255], np.float32) / 255)
    # cyan parts: brighter core + bloom
    cboost = out + (np.minimum(255, out * 1.12 + np.array([30, 28, 8], np.float32)) - out) * cyan[..., None]
    out = cboost
    glow = cv2.GaussianBlur((cyan * a).astype(np.float32), (0, 0), 3.2) * 1.35
    gcol = np.array([235, 255, 150], np.float32)
    out = out + (255 - out) * (np.clip(glow, 0, 1) * 0.45)[..., None] * (gcol / 255)
    a2 = np.maximum(a, np.clip(glow, 0, 1) * 0.55)
    # where new glow alpha appears outside the body, colour = glow colour
    outside = (a < 0.02)
    out = np.where(outside[..., None], gcol, out)
    res = np.dstack([np.clip(out, 0, 255), np.clip(a2 * 255, 0, 255)]).astype(np.uint8)
    return res
