# gen_engine_patches.py <mods dir> <out js>: R79-PF5 engine patches (UI back to the original look).
# Keeps only: two UI bug fixes (duplicate settings gear on the home settings screen, defeat title wider than its frame)
# and the lake placeholder / minimap lake colours that belong to the repainted lakes. Verified offline like before.
import re, sys, os, subprocess, json
MODS, OUT = sys.argv[1], sys.argv[2]
GLOBAL = [('#58bfb1', '#4f8a80'), ('#79cbbc', '#6a9a86'), ('#8f7850', '#7a6448'), ('#72B8AC', '#5a8f86')]
HOOKS = [
 ('js/main.js', 'this.drawSettingsGear514(c,b,G.land?G.resource.h*.82:38*G.k,G.k*.86);', "if(this.state!=='start')this.drawSettingsGear514(c,b,G.land?G.resource.h*.82:38*G.k,G.k*.86);"),
 ('js/main.js', 'const maxTitleW=cw-32;', 'const maxTitleW=cw-84;'),
]
idx = [l.split('\t')[1] for l in open(MODS + '/_index.txt').read().strip().split('\n')]
src = {k: open(os.path.join(MODS, k), encoding='utf-8').read() for k in idx}
G = {o.lower(): n for o, n in GLOBAL}
rx = re.compile(r"(['\"`])(" + '|'.join(re.escape(o) for o, _ in GLOBAL) + r")\1", re.I)
os.makedirs('check', exist_ok=True); bad = []; report = {}
for k, s in src.items():
    s2 = s; n_h = 0
    for mod, nd, rp in HOOKS:
        if mod == k: n_h += s2.count(nd); s2 = s2.replace(nd, rp)
    s2, n_g = rx.subn(lambda m: m.group(1) + G[m.group(2).lower()] + m.group(1), s2)
    if s2 != s:
        report[k] = {'hooks': n_h, 'global': n_g}
        fn = os.path.join('check', k.replace('/', '__') + '.js'); open(fn, 'w', encoding='utf-8').write('const __m=(' + s2 + ');\n')
        r = subprocess.run(['node', '--check', fn], capture_output=True, text=True)
        if r.returncode: bad.append((k, r.stderr[:200]))
print('changed', report, 'syntax errors', bad)
js = r'''/* R79-PF5 engine patches (the R79-PF4 UI restyle was rolled back at the user's request; UI looks as before).
   Applied to the module source before the engine is required:
   - home screen settings: the in-game settings gear was drawn a second time at the top-left (now only during a match)
   - defeat screen: long titles could run past the frame (title fitted 84 px inside the screen instead of 32)
   - lake placeholder blocks and the minimap lake colour follow the repainted lakes
   Never throws: a missing anchor is recorded in globalThis.enginePatchAuditR79PF5 and that patch is skipped. */
(function (G) {
  const DATA = __DATA__;
  G.prepareEnginePatchesR79PF5 = function (modules) {
    const audit = { modules: 0, hooks: [], global: 0, errors: [] };
    const map = new Map(DATA.global.map(([o, n]) => [o.toLowerCase(), n]));
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp("(['\"`])(" + DATA.global.map(x => esc(x[0])).join('|') + ")\\1", 'gi');
    for (const key of Object.keys(modules)) {
      try {
        const fn = modules[key]; if (typeof fn !== 'function') continue;
        let s = fn.toString(); const before = s;
        for (const [mod, nd, rp] of DATA.hooks) if (mod === key) { const n = s.split(nd).length - 1; audit.hooks.push([nd.slice(0, 36), n]); if (n) s = s.split(nd).join(rp); }
        s = s.replace(rx, (m, q, c) => { audit.global++; return q + (map.get(c.toLowerCase()) || c) + q; });
        if (s !== before) { modules[key] = Function('return (' + s + ')')(); audit.modules++; }
      } catch (e) { audit.errors.push(key + ': ' + String(e && e.message || e).slice(0, 160)); }
    }
    G.enginePatchAuditR79PF5 = audit;
    return audit;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
'''.replace('__DATA__', json.dumps({'global': GLOBAL, 'hooks': HOOKS}, ensure_ascii=False))
open(OUT, 'w', encoding='utf-8').write(js); print('wrote', OUT, len(js.encode('utf-8')))
