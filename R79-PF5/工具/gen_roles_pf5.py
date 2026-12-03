#!/usr/bin/env python3
"""gen_roles_pf5.py <r79 root>: 美术馆的角色动画素材（R79-PF5）。
新 = 现在的网页版（web/ 的清单，图在 packsrc/assets 或 web/assets）。
原 = R79-PF2 修改之前的 R79-PF1（公开仓库 5daae71^：清单在 pf5/pf1src，图用 tools/unpack.js 解到 pf5/pf1unpack）。
每个角色、每个动作、每个方向一条帧条（一行正方形格子）。帧按清单里的对齐点（anchor）对齐；
新旧两版帧数相同时用同一个裁切框（原图尺寸不同就先等比缩放到新图大小），切换时停在同一帧；
帧数不同（龙补帧）就各自裁切。
时长：游戏里有固定时长的（攻击、施法、悬浮、扇翅、石头人走路）按游戏；
走路、奔跑这类在游戏里按走过的距离换帧的，统一按每帧 100 毫秒展示。
输出 pf5/gallery/chr/<id>.webp（一张两行：上新下原）和 pf5/gallery/roles.json。"""
import json, os, sys
import numpy as np
from PIL import Image

R = sys.argv[1]; os.chdir(R)
SIDES = {
    'new': {'man': 'web/', 'roots': ['packsrc/assets/', 'web/assets/']},
    'orig': {'man': 'pf5/pf1src/', 'roots': ['pf5/pf1unpack/assets/', 'pf5/pf1src/assets/']},
}
for s in SIDES.values():
    s['alias'] = json.load(open(s['man'] + 'startup-manifest.json'))['exactImageAliases']; s['cache'] = {}
OUT = 'pf5/gallery/chr/'

def J(side, name):
    c = SIDES[side]['cache']
    if name not in c: c[name] = json.load(open(SIDES[side]['man'] + name))
    return c[name]
def path_of(side, p):
    S = SIDES[side]; p = S['alias'].get(p, p); q = p.split('assets/', 1)[1] if 'assets/' in p else p
    for r in S['roots']:
        if os.path.exists(r + q): return r + q
    raise FileNotFoundError(side + ': ' + p)
def entries(lst):
    out = []
    for z in lst:
        if isinstance(z, str): out.append((z, None, None))
        else: out.append((z['file'], z.get('anchor'), z.get('duration')))
    return out

DIRS = ['front', 'back', 'left', 'right']
def per_dir(fn, dirs=DIRS):
    def get(side):
        res = {}
        for d in dirs:
            try: v = fn(side, d)
            except (KeyError, IndexError, TypeError): continue
            if v: res[d] = v
        return res
    return get
def gather(key, views=('front', 'back', 'right')):
    def get(side):
        res = {}
        for v in views:
            lst = ['assets/gather/%s-%s-%d.png' % (key, v, i) for i in range(4)]
            try: [path_of(side, p) for p in lst]
            except FileNotFoundError: continue
            res[v] = entries(lst)
        return res
    return get
def tank(kind):
    def get(side):
        res = {}
        for d in DIRS:
            q = J(side, 'tank-layers-r29.json')['directions'][d]
            pairs = [(1 + i, 0) for i in range(6)] if kind == 'roll' else [(0, 0)] + [(0, 1 + i) for i in range(6)]
            res[d] = [('TANK', (q['hulls'][h], q['turrets'][t]), q['anchor']) for h, t in pairs]
        return res
    return get

# 时长（每帧毫秒）。loop = 循环；act = 动作（frame 0 前面多停 hold 毫秒，方便看清一次完整的动作）
def loop(ms): return ('loop', ms)
def act(ms, hold=400): return ('act', ms, hold)
SPECS = [
 # hall, roleKey, roleName, actionKey, actionName, getter, timing, note
 ('ally', 'elf', '精灵', 'walk', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-walks-v36.json')['roles']['elf'][d])), loop(100)),
 ('ally', 'elf', '精灵', 'gold', '采金', gather('elf-gold'), loop(120)),
 ('ally', 'elf', '精灵', 'wood', '伐木', gather('elf-wood'), loop(120)),
 ('ally', 'worker', '伐木工', 'walk', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-walks-v36.json')['roles']['worker'][d])), loop(100)),
 ('ally', 'worker', '伐木工', 'wood', '伐木', gather('worker-wood'), loop(120)),
 ('ally', 'relic', '圣物精灵', 'walk', '走路', per_dir(lambda s, d: entries(J(s, 'relic-walk.json')['directions'][d])), loop(100)),
 ('ally', 'relic', '圣物精灵', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'elf-attack-v21.json')['directions'][d])), act('dur', 300)),
 ('ally', 'ghostelf', '幽灵精灵', 'hover', '飘行', per_dir(lambda s, d: entries(J(s, 'recovered-hover-v36.json')['roles']['ghostelf'][d])), loop(145)),
 ('ally', 'ghostmech', '幽灵机器人', 'hover', '飘行', per_dir(lambda s, d: entries(J(s, 'recovered-hover-v36.json')['roles']['ghostmech'][d])), loop(145)),
 ('ally', 'ghostmech', '幽灵机器人', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'approved-v7.json')['ghostAttack'][d])), act('dur', 300)),
 ('ally', 'ghostmech', '幽灵机器人', 'cast', '施法姿势', per_dir(lambda s, d: entries(J(s, 'ghost-casts-r35.json')['directions'][d]['frames'])), loop(400)),
 ('ally', 'robot', '普通机器人', 'walk', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-robot.json')['walk'][d] if d in ('left', 'right') else J(s, 'approved-v7.json')['robotWalk'][d])), loop('dur')),
 ('ally', 'robot', '普通机器人', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'approved-v7.json')['robotAttack'][d])), act('dur', 300)),
 ('ally', 'tank', '坦克', 'roll', '行驶', tank('roll'), loop(100)),
 ('ally', 'tank', '坦克', 'fire', '开炮', tank('fire'), ('seq', [600] + [30] * 6)),
 ('enemy', 'demon1', '一段恶魔', 'move', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-stage1.json')['directions'][d]['move'])), loop(100)),
 ('enemy', 'demon1', '一段恶魔', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'recovered-stage1.json')['directions'][d]['attack'])), act(('total', 1050))),
 ('enemy', 'demon2', '二段恶魔', 'walk', '走路', per_dir(lambda s, d: entries(J(s, 'demon2-current.json')['directions'][d]['walk'])), loop(100)),
 ('enemy', 'demon2', '二段恶魔', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'demon2-current.json')['directions'][d]['attack'])), act(('total', 480))),
 ('enemy', 'demon2', '二段恶魔', 'roar', '咆哮', per_dir(lambda s, d: entries(J(s, 'demon2-casts-r34.json')['directions'][d]['skills']['roar'])), act(('total', 800))),
 ('enemy', 'demon2', '二段恶魔', 'summonHound', '召唤猎犬', per_dir(lambda s, d: entries(J(s, 'demon2-casts-r34.json')['directions'][d]['skills']['summonHound'])), act(('total', 800))),
 ('enemy', 'demon2', '二段恶魔', 'useUltimate', '大招', per_dir(lambda s, d: entries(J(s, 'demon2-casts-r34.json')['directions'][d]['skills']['useUltimate'])), act(('total', 800))),
 ('enemy', 'dragon', '龙', 'move', '飞行', per_dir(lambda s, d: entries(J(s, 'recovered-dragon-side-r2.json')['move'] if d == 'side' else J(s, 'recovered-dragon-frontback-r3.json')['views'][d]['move']), ['front', 'back', 'side']), loop(('cycle', 1200))),
 ('enemy', 'dragon', '龙', 'attack', '喷火', per_dir(lambda s, d: entries(J(s, 'recovered-dragon-side-r2.json')['attack'] if d == 'side' else J(s, 'recovered-dragon-frontback-r3.json')['views'][d]['attack']), ['front', 'back', 'side']), act(('total', 480), 500)),
 ('enemy', 'stone', '石头人', 'walk', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-stone-v36.json')['walk'][d])), loop(1580 / 6)),
 ('enemy', 'stone', '石头人', 'throw', '投石', per_dir(lambda s, d: entries(J(s, 'recovered-stone-v36.json')['throw'][d])), act(('list', [309.4, 300, 328.1, 150, 180, 400]))),
 ('enemy', 'stone', '石头人', 'wall', '筑墙', per_dir(lambda s, d: entries(J(s, 'stone-wall-r28.json')['directions'][d]['hands'][0])), act(('list', [225, 525, 300, 450]))),
 ('enemy', 'hound', '猎犬', 'move', '奔跑', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['hound']['move'][d])), loop(100)),
 ('enemy', 'hound', '猎犬', 'attack', '撕咬', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['hound']['attack'][d])), act(('total', 420))),
 ('enemy', 'mini', '小恶魔', 'move', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['mini']['move'][d])), loop(100)),
 ('enemy', 'mini', '小恶魔', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['mini']['attack'][d])), act(('total', 240))),
 ('enemy', 'slime', '史莱姆', 'move', '跳动', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['slime']['move'][d])), loop(100)),
 ('enemy', 'slime', '史莱姆', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['slime']['attack'][d])), act(100)),
 ('enemy', 'ranged', '远程巨魔', 'move', '走路', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['ranged']['move'][d])), loop(100)),
 ('enemy', 'ranged', '远程巨魔', 'attack', '投掷', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['ranged']['attack'][d])), act(('list', [60, 60, 60, 60, 60, 200]))),
 ('enemy', 'bat', '蝙蝠', 'move', '飞行（空手）', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['bat']['move'][d])), loop(195)),
 ('enemy', 'bat', '蝙蝠', 'carry', '飞行（拎钱袋）', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['bat']['carry'][d])), loop(195)),
 ('enemy', 'bat', '蝙蝠', 'attack', '偷袭', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['bat']['attack'][d])), act(195)),
 ('enemy', 'griffin', '狮鹫', 'move', '飞行', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['griffin']['move'][d])), loop(100)),
 ('enemy', 'griffin', '狮鹫', 'attack', '俯冲', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['griffin']['attack'][d])), act(100)),
 ('enemy', 'mammoth', '猛犸', 'move', '行走', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['mammoth']['move'][d])), loop(100)),
 ('enemy', 'mammoth', '猛犸', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'recovered-minions-r2.json')['roles']['mammoth']['attack'][d])), act(100)),
 ('enemy', 'mammoth', '猛犸', 'petrify', '石化施法', per_dir(lambda s, d: entries(J(s, 'mammoth-petrify-r30.json')['directions'][d]['poses'])), act(('list', [195, 190, 192.5, 400]))),
 ('enemy', 'griffinEvo', '进化狮鹫', 'move', '飞行', per_dir(lambda s, d: entries(J(s, 'evolved-minions-r31.json')['roles']['griffin'][d]['move'])), loop(100)),
 ('enemy', 'griffinEvo', '进化狮鹫', 'attack', '俯冲', per_dir(lambda s, d: entries(J(s, 'evolved-minions-r31.json')['roles']['griffin'][d]['attack'])), act(100)),
 ('enemy', 'mammothEvo', '进化猛犸', 'move', '行走', per_dir(lambda s, d: entries(J(s, 'evolved-minions-r31.json')['roles']['mammoth'][d]['move'])), loop(100)),
 ('enemy', 'mammothEvo', '进化猛犸', 'attack', '攻击', per_dir(lambda s, d: entries(J(s, 'evolved-minions-r31.json')['roles']['mammoth'][d]['attack'])), act(100)),
 ('enemy', 'mammothEvo', '进化猛犸', 'cast', '施法', per_dir(lambda s, d: entries(J(s, 'evolved-mammoth-cast-r31.json')['directions'][d]['poses'])), act(('list', [195, 190, 192.5, 400]))),
]

def durations(timing, ents, n):
    kind, spec = timing[0], timing[1]
    if kind == 'seq': return [[i, ms] for i, ms in enumerate(spec)]
    if spec == 'dur': ms = [float(e[2] or 100) for e in ents]
    elif isinstance(spec, (int, float)): ms = [float(spec)] * n
    elif spec[0] == 'total' or spec[0] == 'cycle': ms = [spec[1] / n] * n
    elif spec[0] == 'list':
        L = spec[1]; ms = [float(L[min(i, len(L) - 1)]) for i in range(n)] if n >= len(L) else [sum(L) / n] * n
    seq = [[i, round(m, 1)] for i, m in enumerate(ms)]
    if kind == 'act': seq[0][1] = round(seq[0][1] + timing[2], 1)
    return seq

def load_frames(side, ents):
    out = []
    for e in ents:
        if e[0] == 'TANK':
            h, t = e[1]; a = Image.open(path_of(side, h)).convert('RGBA'); b = Image.open(path_of(side, t)).convert('RGBA')
            a.alpha_composite(b); im = np.array(a); anc = e[2]
        else:
            im = np.array(Image.open(path_of(side, e[0])).convert('RGBA')); anc = e[1]
        if anc is None: anc = [im.shape[1] / 2, im.shape[0]]
        out.append([im, [float(anc[0]), float(anc[1])]])
    return out

def scale_frames(F, s):
    if abs(s - 1) < 0.03: return F
    G = []
    for im, (ax, ay) in F:
        h, w = im.shape[:2]; p = Image.fromarray(im).resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
        G.append([np.array(p), [ax * s, ay * s]])
    return G

def layout(frame_sets, pad=6):
    # 所有帧的对齐点放在同一点，算出整体裁切框
    x0 = y0 = 10 ** 9; x1 = y1 = -10 ** 9
    for F in frame_sets:
        for im, (ax, ay) in F:
            m = im[:, :, 3] > 8
            if not m.any(): continue
            ys, xs = np.nonzero(m)
            x0 = min(x0, xs.min() - ax); x1 = max(x1, xs.max() + 1 - ax); y0 = min(y0, ys.min() - ay); y1 = max(y1, ys.max() + 1 - ay)
    bw, bh = int(np.ceil(x1 - x0)) + 2 * pad, int(np.ceil(y1 - y0)) + 2 * pad
    S = max(bw, bh)
    return {'x0': x0 - pad - (S - bw) / 2, 'y0': y0 - pad - (S - bh), 'S': S}   # 水平居中、贴底

def strip(F, L):
    S = L['S']; out = Image.new('RGBA', (S * len(F), S), (0, 0, 0, 0))
    for i, (im, (ax, ay)) in enumerate(F):
        x = int(round(-ax - L['x0'])); y = int(round(-ay - L['y0']))
        canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        src = Image.fromarray(im)
        # 贴到格子里（裁掉超出部分）
        sx0, sy0 = max(0, -x), max(0, -y); dx0, dy0 = max(0, x), max(0, y)
        w = min(src.width - sx0, S - dx0); h = min(src.height - sy0, S - dy0)
        if w > 0 and h > 0: canvas.alpha_composite(src.crop((sx0, sy0, sx0 + w, sy0 + h)), (dx0, dy0))
        out.paste(canvas, (i * S, 0))
    return out

os.makedirs(OUT, exist_ok=True)
meta = []; total = 0; missing = []
for hall, rk, rn, ak, an, getter, timing in SPECS:
    gn, go = getter('new'), getter('orig')
    dirs = {}
    for d, ents_n in gn.items():
        ents_o = go.get(d)
        Fn = load_frames('new', ents_n)
        if not ents_o: missing.append('%s/%s/%s' % (rk, ak, d)); ents_o = ents_n; Fo = load_frames('new', ents_n); orig_is_new = True
        else: Fo = load_frames('orig', ents_o); orig_is_new = False
        same_n = len(Fn) == len(Fo)
        if same_n:
            s = Fn[0][0].shape[0] / Fo[0][0].shape[0]
            if abs(s - 1) > 0.03 and abs(Fn[0][0].shape[1] / Fo[0][0].shape[1] - s) < 0.05 * s: Fo = scale_frames(Fo, s)
            L = layout([Fn, Fo]); Ln = Lo = L
        else:
            Ln, Lo = layout([Fn]), layout([Fo])
        sn, so = strip(Fn, Ln), strip(Fo, Lo)
        cn, co = Ln['S'], Lo['S']
        CAP = 440   # 格子超过 440 像素的（龙、猛犸施法等）等比缩到 440，控制下载量；美术馆里最多放大到两倍
        if cn > CAP: sn = sn.resize((CAP * len(Fn), CAP), Image.LANCZOS); cn = CAP
        if co > CAP: so = so.resize((CAP * len(Fo), CAP), Image.LANCZOS); co = CAP
        if same_n and sn.size == so.size:   # 有 0.2% 以上的像素差超过 24 级才算「PF2 改过」
            dd = np.abs(np.asarray(sn, dtype=np.int16) - np.asarray(so, dtype=np.int16)).max(2)
            changed = bool((dd > 24).mean() > 0.002)
        else:
            changed = True
        sid = '%s-%s-%s' % (rk, ak, d)
        # 一张图两行：上 = 新，下 = 原（R79-PF1）。两行格子一样大，切换新旧不用重新下载
        S = max(cn, co)
        if cn != S: sn = sn.resize((S * len(Fn), S), Image.LANCZOS)
        if co != S: so = so.resize((S * len(Fo), S), Image.LANCZOS)
        C = max(len(Fn), len(Fo)); sheet = Image.new('RGBA', (S * C, 2 * S), (0, 0, 0, 0))
        sheet.paste(sn, (0, 0)); sheet.paste(so, (0, S))
        p = OUT + sid + '.webp'; sheet.save(p, 'WEBP', quality=86, method=6, alpha_quality=90); total += os.path.getsize(p)
        dirs[d] = {'id': sid, 'changed': changed, 'cols': C, 'cell': S,
                   'new': {'n': len(Fn), 'seq': durations(timing, ents_n, len(Fn))},
                   'orig': {'n': len(Fo), 'seq': durations(timing, ents_o, len(Fo))}}
    meta.append({'hall': hall, 'role': rk, 'roleName': rn, 'action': ak, 'actionName': an, 'dirs': dirs,
                 'default': 'front' if 'front' in dirs else list(dirs)[0], 'timing': timing[0] if timing[0] != 'act' else 'act'})
    print('%-10s %-12s dirs %s changed %s n %s' % (rn, an, ','.join(dirs), sum(v['changed'] for v in dirs.values()),
                                                  [(v['new']['n'], v['orig']['n']) for v in dirs.values()][:1]), flush=True)
json.dump(meta, open('pf5/gallery/roles.json', 'w'), ensure_ascii=False, indent=0)
print('actions', len(meta), 'sheets', sum(len(m['dirs']) for m in meta), 'bytes %.1f MB' % (total / 1048576), 'orig missing', missing)
