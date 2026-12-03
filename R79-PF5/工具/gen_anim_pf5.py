#!/usr/bin/env python3
"""gen_anim_pf5.py <r79 root>: 美术馆的建筑动画素材（R79-PF5）。
帧序和每帧时长都取自游戏里的覆盖脚本和清单：
  开火：箭塔、炮塔 1 级 = arrow-aa-l1.json / cannon-l1.json，2–6 级 = arrow-higher / cannon-higher；
        防空塔 1 级 = arrow-aa-l1.json，2–6 级 = aa-higher（左右两管轮流开火）。
        箭塔：瞄准 100 ms → 75 → 80 → 105 ms；炮塔：瞄准 100 ms → 90 → 110 → 130 ms；
        防空塔：每管 100 → 120 ms。两次开火之间的停顿是为了方便看，游戏里按攻击间隔。
  放置：placement.json 的 placement-preview-drop，4 帧 50 / 75 / 85 / 55 ms。
每段动画新旧两版用同一个裁切框，拼成一行正方形格子（帧条），切换新旧时停在同一帧。
新 = packsrc/assets，原 = art/pf4-matte/orig（交易所用 pf5/base 的 R79-PF2 彩色版）。
输出 pf5/gallery/anim/{new,orig}/<id>.webp 和 pf5/gallery/anim.json。"""
import json, os, sys
import numpy as np
from PIL import Image

R = sys.argv[1]; os.chdir(R)
W = 'web/'; NEW = 'packsrc/assets/'; ORIG = 'art/pf4-matte/orig/'; BASE = 'pf5/base/'
OUT = 'pf5/gallery/anim/'
al = json.load(open(W + 'startup-manifest.json'))['exactImageAliases']
processed = set('assets/' + r[0] for r in json.load(open('pf5/changes-pf5.json')))

def rel(p):
    p = al.get(p, p)
    assert p in processed, 'frame not in the texture pass: ' + p
    return p.split('assets/', 1)[1]
def src(r, ver):
    if ver == 'new': return NEW + r
    b = BASE + r.replace('/', '__')
    return b if os.path.exists(b) else ORIG + r

NAMES = {'house': '基地', 'houseForPeasants': '房屋', 'warehouse': '仓库', 'goldMine': '金矿厂', 'exchange': '交易所',
         'repairShop': '修理厂', 'tankFactory': '坦克厂', 'tankLab': '坦克改造厂', 'robotFactory': '机器人工厂',
         'robotLab': '机器人改造厂', 'tower': '箭塔', 'cannonTower': '炮塔', 'anti': '防空塔', 'iceTower': '冰霜塔',
         'manaTower': '魔法光塔', 'net': '捕网塔', 'watchtower': '哨塔', 'altar': '治疗祭坛', 'wall': '城墙'}
SEQ = {
    'tower': [[0, 600], [1, 100], [2, 75], [3, 80], [4, 105]],
    'cannonTower': [[0, 600], [1, 100], [2, 90], [3, 110], [4, 130]],
    'anti': [[0, 450], [1, 100], [2, 120], [0, 450], [3, 100], [4, 120]],
}
anims = []   # (id, group, name, lv, [rel frames], seq)
L1 = json.load(open(W + 'arrow-aa-l1.json'))['buildings']; C1 = json.load(open(W + 'cannon-l1.json'))
HI = {'tower': json.load(open(W + 'arrow-higher.json'))['levels'], 'cannonTower': json.load(open(W + 'cannon-higher.json'))['levels'],
      'anti': json.load(open(W + 'aa-higher.json'))['levels']}
for k in ('tower', 'cannonTower', 'anti'):
    for lv in range(1, 7):
        fr = (C1['frames'] if k == 'cannonTower' else L1[k]['frames']) if lv == 1 else HI[k][str(lv)]['frames']
        anims.append(('fire-%s-%d' % (k, lv), 'fire', NAMES[k], lv, [rel(x) for x in fr], SEQ[k]))
P = json.load(open(W + 'placement.json'))
ORDER = ['house', 'houseForPeasants', 'warehouse', 'goldMine', 'exchange', 'repairShop', 'tankFactory', 'tankLab', 'robotFactory',
         'robotLab', 'tower', 'cannonTower', 'anti', 'iceTower', 'manaTower', 'net', 'watchtower', 'altar', 'wall']
assert sorted(ORDER) == sorted(P.keys()), sorted(P.keys())
for k in ORDER:
    cels = P[k]['cels']; ms = [c['ms'] for c in cels]
    seq = [[0, 700 + ms[0]]] + [[i, ms[i]] for i in range(1, len(cels))]
    anims.append(('place-' + k, 'place', NAMES[k], 1, [rel(c['file']) for c in cels], seq))

def load(p):
    return np.array(Image.open(p).convert('RGBA'))
os.makedirs(OUT + 'new', exist_ok=True); os.makedirs(OUT + 'orig', exist_ok=True)
meta = []; total = 0; flick = []
for aid, grp, name, lv, frames, seq in anims:
    F = {v: [load(src(r, v)) for r in frames] for v in ('new', 'orig')}
    h, w = F['new'][0].shape[:2]
    assert all(a.shape[:2] == (h, w) for v in F for a in F[v]), aid
    a = np.zeros((h, w), bool)
    for v in F:
        for im in F[v]: a |= im[:, :, 3] > 8
    ys, xs = np.nonzero(a); pad = 4
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad); x1, y1 = min(w, xs.max() + 1 + pad), min(h, ys.max() + 1 + pad)
    bw, bh = x1 - x0, y1 - y0; S = max(bw, bh); ox, oy = (S - bw) // 2, S - bh   # 水平居中、贴底
    for v in F:
        strip = np.zeros((S, S * len(frames), 4), np.uint8)
        for i, im in enumerate(F[v]): strip[oy:oy + bh, i * S + ox:i * S + ox + bw] = im[y0:y1, x0:x1]
        p = OUT + v + '/' + aid + '.webp'
        Image.fromarray(strip).save(p, 'WEBP', quality=90, method=6, alpha_quality=100)
        total += os.path.getsize(p)
    # 静止不动的部分（原图前后两帧完全相同的像素），新质感前后两帧也应该一样，否则播放时会闪
    if grp == 'fire':
        o, n = F['orig'], F['new']; worst = 0.0
        for i in range(1, len(frames)):
            same = (np.abs(o[0].astype(int) - o[i].astype(int)).max(2) == 0) & (o[0][:, :, 3] > 200)
            if same.sum() < 500: continue
            d = np.abs(n[0].astype(int) - n[i].astype(int))[:, :, :3].max(2)[same]
            worst = max(worst, float(np.percentile(d, 99)))
        flick.append((aid, round(worst, 1)))
    meta.append({'id': aid, 'group': grp, 'name': name, 'lv': lv, 'n': len(frames), 'cell': int(S), 'seq': seq,
                 'frames': frames})
json.dump(meta, open('pf5/gallery/anim.json', 'w'), ensure_ascii=False, indent=0)
print('animations', len(meta), 'files', 2 * len(meta), 'bytes %.1f MB' % (total / 1048576))
print('static-part change between frames (99th pct, 0-255):', flick)
