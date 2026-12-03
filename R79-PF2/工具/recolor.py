# recolor.py: palette remap for building art (soft hue masks in HSV, outlines kept dark)
import cv2, numpy as np
def hue_w(h, center, half, soft=6):
    d = np.abs(((h - center + 90) % 180) - 90)
    return np.clip((half + soft - d) / soft, 0, 1)
def recolor(im, roof_hue, roof_sat=1.15, roof_val=(1.12, 20), wood_lift=(1.2, 24), shadow_lift=26, sat_all=1.06, gold=(1.08, 10), red_hue=None, interior=None, roof_min_s=35, cream=0):
    bgr = im[..., :3].astype(np.float32); a = im[..., 3]
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    ink = np.clip((v - 48) / 30, 0, 1)                       # 0 on dark outlines, 1 above V~78
    roof = hue_w(h, 85, 18) * np.clip((s - roof_min_s) / 25, 0, 1)
    wood = hue_w(h, 13, 9) * np.clip((s - 60) / 30, 0, 1) * np.clip((185 - v) / 30, 0, 1)
    gld = hue_w(h, 24, 7) * np.clip((s - 110) / 25, 0, 1) * np.clip((v - 140) / 25, 0, 1)
    red = (hue_w(h, 0, 6)) * np.clip((s - 100) / 30, 0, 1)
    # roof: rotate hue, richer and lighter
    dh = ((roof_hue - h + 90) % 180) - 90
    h2 = h + dh * roof
    s2 = s * (1 + (roof_sat - 1) * roof)
    v2 = v + ((v * roof_val[0] + roof_val[1]) - v) * roof * ink
    # wood: lighter honey brown
    v2 = v2 + ((v2 * wood_lift[0] + wood_lift[1]) - v2) * wood * ink
    s2 = s2 * (1 - 0.1 * wood)
    # gold: brighter
    s2 = s2 * (1 + (gold[0] - 1) * gld); v2 = v2 + gold[1] * gld
    if red_hue is not None:
        dr = ((red_hue - h2 + 90) % 180) - 90; h2 = h2 + dr * red
    # general shadow lift (not on ink), slight saturation boost
    v2 = v2 + shadow_lift * (1 - v2 / 255) * ink * np.clip((v2 - 40) / 40, 0, 1)
    s2 = s2 * sat_all
    if cream:
        cw = np.clip((60 - s) / 30, 0, 1) * np.clip((v - 150) / 40, 0, 1)
        v2 = v2 + cream * cw
    if interior:
        # large near-black areas (shop openings) become a warm lit interior; thin ink lines stay dark
        dark = ((v < 72) & (a > 200)).astype(np.uint8)
        big = cv2.dilate(cv2.erode(dark, np.ones((5, 5), np.uint8)), np.ones((5, 5), np.uint8))
        m = cv2.GaussianBlur(big.astype(np.float32), (0, 0), 1.6) * dark
        tv, ts, th = interior
        yy = np.linspace(1.15, 0.8, v.shape[0])[:, None]          # a little brighter near the top (lamp light)
        v2 = v2 + (np.maximum(v2, tv * yy) - v2) * m
        s2 = s2 + (ts - s2) * m * 0.8
        h2 = h2 + ((((th - h2) + 90) % 180) - 90) * m
    out = cv2.cvtColor(np.dstack([np.mod(h2, 180), np.clip(s2, 0, 255), np.clip(v2, 0, 255)]).astype(np.uint8), cv2.COLOR_HSV2BGR)
    return np.dstack([out, a])
