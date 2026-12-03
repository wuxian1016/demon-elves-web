# gen_ui_skin.py <mods dir> <game-proto.json> <out js>: builds ui-skin-r79pf4.js (palette remap + hooks), verified offline
import json, re, sys, os, subprocess
MODS, PROTO, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
GLOBAL = [
 ('#09a650', '#5e7d37'), ('#284554', '#45596b'), ('#24473a', '#4b3626'), ('#984740', '#8e3d2c'), ('#96700E', '#8f6f34'), ('#555B60', '#6b645a'),
 ('#b6d4a5', '#d4c08a'), ('#738d97', '#a08a5c'), ('#70501e', '#4a3418'), ('#dab45e', '#b8924a'), ('#f3d991', '#dcc58d'),
 ('rgba(8,26,22,.68)', 'rgba(46,32,22,.90)'), ('#54e3ff', '#e2bf72'), ('#102a32', '#2b1e14'), ('rgba(5,14,22,.72)', 'rgba(24,16,9,.70)'),
 ('#315b43', '#5a6e36'), ('#669778', '#7d9450'), ('#4c6058', '#5a5248'), ('#152D39', '#2c2219'),
 ('rgba(17,39,31,.90)', 'rgba(44,31,21,.92)'), ('rgba(17,39,31,.94)', 'rgba(44,31,21,.94)'), ('rgba(17,44,36,.86)', 'rgba(46,33,22,.88)'), ('#7BA793', '#b8924a'),
 ('rgba(10,33,21,.64)', 'rgba(40,28,18,.74)'), ('rgba(129,226,166,.70)', 'rgba(214,184,120,.78)'), ('#F0FFF0', '#f6ecd2'),
 ('rgba(8,21,17,.90)', 'rgba(40,28,19,.90)'), ('rgba(8,21,17,.92)', 'rgba(40,28,19,.92)'), ('rgba(8,30,23,.78)', 'rgba(42,30,20,.82)'), ('rgba(5,35,26,.94)', 'rgba(44,31,21,.95)'),
 ('rgba(4,15,10,.5)', 'rgba(20,13,7,.5)'), ('rgba(4,15,10,.6)', 'rgba(20,13,7,.6)'), ('rgba(4,15,10,.45)', 'rgba(20,13,7,.45)'),
 ('rgba(129, 212, 250, 0.15)', 'rgba(255, 226, 170, 0.08)'),
 ('rgba(25,56,45,.38)', 'rgba(44,30,20,.40)'), ('rgba(27,47,51,.96)', 'rgba(44,31,21,.96)'), ('rgba(24,47,28,.94)', 'rgba(46,34,22,.94)'), ('rgba(25,39,39,.97)', 'rgba(44,31,21,.97)'),
 ('#203B31', '#3a2c1f'), ('#294252', '#4a3a2a'), ('#317351', '#5e7d37'), ('#9D433B', '#8e3d2c'), ('#B4D9AA', '#d4c08a'), ('#71868F', '#9c8458'),
 ('#329460', '#5e7d37'), ('#3B829C', '#45596b'), ('#298453', '#5e7d37'), ('#62686A', '#6b645a'),
 ('#58bfb1', '#4f8a80'), ('#79cbbc', '#6a9a86'), ('#8f7850', '#7a6448'), ('#72B8AC', '#5a8f86'),
 ('#E7CA83', '#d6bb7c'), ('#D9B368', '#c3a160'), ('#BE984F', '#9f7d42'),
 ('#fff2b6', '#efdcab'), ('#edc879', '#cfae6a'), ('#ad752d', '#8f6430'), ('#f4d68d', '#dcc58d'), ('#93612b', '#7a5428'),
 ('#19c878', '#7d9a4a'), ('#617978', '#6f6253'), ('#29454b', '#45596b'),
 ('#64f08e', '#8fd06a'), ('#c3ffd0', '#e4f2c4'), ('rgba(89,253,140,.52)', 'rgba(170,220,110,.45)'),
 ('#1c3424', '#2a1d14'), ('#102619', '#2a1d14'),
 ('rgba(20, 20, 20, 0.72)', 'rgba(44, 30, 19, 0.80)'),
 ('rgba(5,17,20,.58)', 'rgba(30,20,12,.58)'), ('rgba(5,17,20,.49)', 'rgba(30,20,12,.49)'), ('rgba(5,17,20,.18)', 'rgba(30,20,12,.18)'), ('rgba(5,17,20,0)', 'rgba(30,20,12,0)'),
]
SCOPED_METHODS = ['compactUpgradePanel395', 'landscapeUpgradePanel396', 'drawUpgradePanel', 'drawBuildMenu', 'drawBuiltMenu', 'drawSaveSlots']
SCOPED_COLORS = {'#80DEEA': '#e3cf98', '#90A4AE': '#b9ab8e', '#B0BEC5': '#d6c9aa', '#CFD8DC': '#e8dec6', '#E0E0E0': '#efe4cb', '#A5D6A7': '#c8d79a',
                 '#ced8cc': '#e3d7bd', '#bac9ba': '#d1c3a3', '#12271e': '#2a1d14', '#79c89a': '#a8c070'}
HOOKS = [  # (module, needle, replacement)
 ('js/main.js', 'paintUiFrame588(c,x,y,w,h,badge=true,glass=false){', 'paintUiFrame588(c,x,y,w,h,badge=true,glass=false){if(globalThis.uiSkinR79PF4&&!globalThis.r79pf4Off&&globalThis.uiSkinR79PF4.frame(this,c,x,y,w,h,badge,glass))return;'),
 ('js/main.js', "uiButton504(c,b,color='#284554',ornate=false){", "uiButton504(c,b,color='#284554',ornate=false){if(globalThis.uiSkinR79PF4&&!globalThis.r79pf4Off&&globalThis.uiSkinR79PF4.button(this,c,b,color,ornate))return;"),
 ('js/main.js', 'drawPressedButton(b){', 'drawPressedButton(b){if(globalThis.uiSkinR79PF4&&!globalThis.r79pf4Off&&globalThis.uiSkinR79PF4.pressed(this,b))return;'),
 ('js/main.js', 'this.drawSettingsGear514(c,b,G.land?G.resource.h*.82:38*G.k,G.k*.86);', "if(this.state!=='start')this.drawSettingsGear514(c,b,G.land?G.resource.h*.82:38*G.k,G.k*.86);"),
 ('js/main.js', 'const maxTitleW=cw-32;', 'const maxTitleW=cw-84;'),
 ('js/main.js', 'px monospace`', 'px sans-serif`'),
 ('js/main.js', "ctx.arc(kx,ky,joy.r*0.42,0,Math.PI*2);ctx.fillStyle='#284554';", "ctx.arc(kx,ky,joy.r*0.42,0,Math.PI*2);ctx.fillStyle='#6b5034';"),
 ('js/main.js', "b.slot===panel.selected?'#315b43':'#284554')", "b.slot===panel.selected?'#5a6e36':'#5a4430')"),
]
idx = [l.split('\t')[1] for l in open(MODS + '/_index.txt').read().strip().split('\n')]
src = {k: open(os.path.join(MODS, k), encoding='utf-8').read() for k in idx}
ms = json.load(open(PROTO))['levels'][0]['methods']
main = src['js/main.js']
# scoped needles (computed on the ORIGINAL text, before hooks/global)
scoped = []
for name in SCOPED_METHODS:
    t = ms[name]; base = main.find(t); assert base >= 0 and main.count(t) == 1, name
    for col, new in SCOPED_COLORS.items():
        for m in re.finditer(r"(['\"])" + re.escape(col) + r"\1", t, re.I):
            p = base + m.start(); L = len(m.group(0)); a = b = 12
            while True:
                nd = main[p - a:p + L + b]
                if main.count(nd) == 1: break
                a += 8; b += 8
            scoped.append(['js/main.js', nd, nd.replace(m.group(0), m.group(1) + new + m.group(1))])
# simulate exactly what the JS will do: hooks -> scoped -> global
def apply(k, s, audit):
    for mod, nd, rp in HOOKS:
        if mod != k: continue
        n = s.count(nd); audit.append(('hook', nd[:40], n))
        s = s.replace(nd, rp)
    for mod, nd, rp in scoped:
        if mod != k: continue
        n = s.count(nd); audit.append(('scoped', nd[:30], n))
        if n == 1: s = s.replace(nd, rp)
    G = {o.lower(): n for o, n in GLOBAL}
    rx = re.compile(r"(['\"`])(" + '|'.join(re.escape(o) for o, _ in sorted(GLOBAL, key=lambda x: -len(x[0]))) + r")\1", re.I)
    cnt = [0]
    def sub(m): cnt[0] += 1; return m.group(1) + G[m.group(2).lower()] + m.group(1)
    s = rx.sub(sub, s)
    if cnt[0]: audit.append(('global', k, cnt[0]))
    return s
os.makedirs('check', exist_ok=True); bad = []; changed = {}
for k, s in src.items():
    audit = []; s2 = apply(k, s, audit)
    if s2 != s:
        changed[k] = audit
        fn = os.path.join('check', k.replace('/', '__') + '.js'); open(fn, 'w', encoding='utf-8').write('const __m=(' + s2 + ');\n')
        r = subprocess.run(['node', '--check', fn], capture_output=True, text=True)
        if r.returncode: bad.append((k, r.stderr[:300]))
hooks_ok = all(any(a[0] == 'hook' and a[2] >= 1 for a in changed.get(m, [])) for m, _, _ in HOOKS)
print('changed modules', len(changed), 'syntax errors', bad)
for k, a in changed.items(): print(' ', k, [x for x in a if x[0] != 'scoped'][:8], 'scoped', sum(1 for x in a if x[0] == 'scoped' and x[2] == 1), '/', sum(1 for x in a if x[0] == 'scoped'))
for mod, nd, rp in HOOKS: print('hook', repr(nd[:50]), main.count(nd))
# write the JS
data = {'global': GLOBAL, 'scoped': scoped, 'hooks': HOOKS}
js = open('ui-skin-runtime.js', encoding='utf-8').read().replace('/*__DATA__*/null', json.dumps(data, ensure_ascii=False))
open(OUT, 'w', encoding='utf-8').write(js); print('wrote', OUT, len(js))
