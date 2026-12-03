# stats_pf5.py <r79 root>: R79-PF5 建筑改前改后的亮度、饱和度和色相偏移（只统计不透明像素）
import cv2, numpy as np, json, os, glob, sys
os.chdir(sys.argv[1])
rows = json.load(open('pf5/changes-pf5.json'))
ORIG = 'art/pf4-matte/orig'; BASE = 'pf5/base'; NEW = 'packsrc/assets'
same = []; diff = []
for f in sorted(glob.glob('pf5/proto/*.png')):
    rel = os.path.basename(f).replace('__', '/')
    p = NEW + '/' + rel
    if not os.path.exists(p): diff.append((rel, 'missing')); continue
    a = cv2.imread(f, cv2.IMREAD_UNCHANGED); b = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if a.shape != b.shape: diff.append((rel, 'shape', a.shape, b.shape)); continue
    d = int(np.abs(a.astype(int) - b.astype(int)).max()); (same if d <= 2 else diff).append((rel, d))
print('proto vs final: same', len(same), 'diff', diff[:5])
def hsv(path):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if im is None: return None
    if im.shape[2] == 3: im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    m = im[:, :, 3] > 128; h = cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2HSV_FULL)
    return h[m]
pools = {'all_b': [], 'all_a': [], 'ex_b': [], 'ex_a': []}; hue = []; per = []
rng = np.random.default_rng(0)
for rel, src, b0, b1 in rows:
    ex = src == 'exchange-pf2'
    before = (BASE + '/' + rel.replace('/', '__')) if ex else ORIG + '/' + rel
    A = hsv(before); B = hsv(NEW + '/' + rel)
    if A is None or B is None or len(A) != len(B): per.append([rel, 'skip']); continue
    idx = rng.choice(len(A), size=min(len(A), 4000), replace=False)
    k = 'ex' if ex else 'all'
    pools[k + '_b'].append(A[idx]); pools[k + '_a'].append(B[idx])
    sat = (A[:, 1] > 60) & (B[:, 1] > 40)
    dh = np.abs(((B[sat, 0].astype(int) - A[sat, 0].astype(int) + 128) % 256) - 128) * 360 / 256
    hue.append(dh)
    per.append([rel, src, float(np.median(A[:, 2])), float(np.median(B[:, 2])), float(np.median(A[:, 1])), float(np.median(B[:, 1])), round(float(np.median(dh)) if len(dh) else 0.0, 2)])
out = []
for k, name in (('all', '除交易所外 %d 张（改前 = R79-PF4 之前的原图）'), ('ex', '交易所 %d 张（改前 = R79-PF2 彩色版）')):
    b = np.concatenate(pools[k + '_b']); a = np.concatenate(pools[k + '_a']); n = len(pools[k + '_b'])
    vb, va = np.median(b[:, 2]), np.median(a[:, 2]); sb, sa = np.median(b[:, 1]), np.median(a[:, 1])
    out.append((name % n) + ' | 亮度(V 中位数) %d -> %d (%+.0f%%) | 饱和度(S 中位数) %d -> %d (%+.0f%%)' % (vb, va, (va / vb - 1) * 100, sb, sa, (sa / sb - 1) * 100))
H = np.concatenate(hue)
out.append('色相偏移（饱和像素，单位：度）：中位数 %.1f，90%% 分位 %.1f，99%% 分位 %.1f' % (np.median(H), np.percentile(H, 90), np.percentile(H, 99)))
print('\n'.join(out)); print('skipped', [p for p in per if p[1] == 'skip'][:5])
open('pf5/data/stats.txt', 'w').write('\n'.join(out) + '\n')
json.dump(per, open('pf5/data/per.json', 'w'), ensure_ascii=False, indent=0)
