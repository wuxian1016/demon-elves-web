# R79-PF3: exchange L1/L2/L3 in the real game (phone viewport), with neighbours, plus which cels were painted
import json
async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    await H.js("""(() => { const w = previewEngine.runtime.window, a = w.confirmedNonDefenseArtR43; window.__exDraws = {}; if (!a) return;
      const p = a.paint; a.paint = function (c, b, key, level, index, route) { if (key === 'exchange') { const z = a.manifest.families.exchange?.[level]?.[index]; const k = (z ? z.path : '?') + ' L' + level; window.__exDraws[k] = (window.__exDraws[k] || 0) + 1; } return p.apply(this, arguments); }; })()""")
    while True:
        r = await H.js("__h.ff(15)")
        n = await H.js("previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).length")
        if n >= 3 or r['wave'] >= 9: break
    ex = json.loads(await H.js("JSON.stringify(previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).slice(0, 3).map(b => [b.x, b.y, b.level]))"))
    print('exchanges', ex, r)
    await H.js("(() => { const L = previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).slice(0, 3); L.forEach((b, i) => { b.level = i + 1; }); })()")
    for i, (x, y, lv) in enumerate(ex):
        await H.js("__h.cam(%f, %f, 1.0)" % (x, y)); await H.wait(0.7); await H.snap('ex-L%d-z10' % (i + 1))
        await H.js("__h.cam(%f, %f, 2.2)" % (x, y - 10)); await H.wait(0.7); await H.snap('ex-L%d-z22' % (i + 1))
    print('draws', await H.js("JSON.stringify(window.__exDraws)"))
    print('tone', await H.js("JSON.stringify((() => { const a = previewEngine.runtime.window.confirmedNonDefenseArtR43; return a ? a.toneAudit.map(t => [t.level, t.changed]) : 'no api'; })())"))
    print('label', await H.js("previewEngine.runtime.runtime && previewEngine.runtime.runtime.releaseLabel"))
