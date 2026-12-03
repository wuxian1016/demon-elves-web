import json
CL = """(() => { const s = __h.hostiles().filter(h => h.waveHound && !h.waveBat && !h.waveGriffinBN && !h.waveRangedTrollBN && !h.waveMammothBN && !h.waveStone && h.actionKind === 'bite' && h.actionAnim > 0); let best = null, bn = 0; for (const a of s) { const n = s.filter(b => Math.hypot(b.x - a.x, b.y - a.y) < 40).length; if (n > bn) { bn = n; best = a; } } return best ? [best.x, best.y, bn] : null; })()"""
AA = """(() => { const g = previewEngine.game; for (const b of g.buildings) { if (b.dead || b.airDefenseKindBN !== 'antiAir') continue; const t = __h.hostiles().find(h => (h.waveBat && h.airborne || h.waveGriffinBN && h.airborne) && Math.hypot(h.x - b.x, h.y - b.y) < b.range * 0.8); if (t) return [(b.x + t.x) / 2, (b.y + t.y) / 2 - 20, b.level]; } return null; })()"""
async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    await H.js("__h.ff(95)")
    best = None
    for k in range(40):
        await H.js("__h.ff(1.5)")
        c = await H.js(CL)
        if c and (not best or c[2] > best[2]): best = c
        if c and c[2] >= 5: break
    print('slime cluster', best)
    if best:
        await H.js("__h.cam(%f, %f, 1.8)" % (best[0], best[1])); await H.wait(1.0); await H.snap('20-slimes'); await H.wait(0.6); await H.snap('21-slimes')
    while True:
        r = await H.js("__h.ff(10)")
        if r['wave'] >= 8: break
    found = None
    for k in range(80):
        await H.js("__h.ff(0.5)")
        found = await H.js(AA)
        if found: break
    print('aa', found)
    if found:
        await H.js("__h.cam(%f, %f, 1.1)" % (found[0], found[1]))
        for i in range(6): await H.wait(0.13); await H.snap('22-aa-%d' % i)
    print(await H.js("JSON.stringify(window.aaShellR79PF2 && window.aaShellR79PF2.audit)"))
