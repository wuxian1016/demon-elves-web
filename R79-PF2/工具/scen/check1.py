import json
async def shoot(H, expr, name, mul=1.0, settle=0.5, n=1, gap=0.15):
    pos = await H.js("(() => { const e = (%s); return e ? [e.x, e.y] : null })()" % expr)
    if not pos: print('missing', name); return None
    await H.js("__h.cam(%f, %f, %f)" % (pos[0], pos[1], mul))
    await H.wait(settle)
    for i in range(n):
        await H.snap(name + ('' if n == 1 else '-%d' % i)); await H.wait(gap)
    return pos
async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    # slimes bunching on a wall: find the densest biting cluster
    best = None
    for k in range(12):
        r = await H.js("__h.ff(5)")
        c = await H.js("""(() => { const s = __h.hostiles().filter(h => h.waveHound && !h.waveBat && !h.waveGriffinBN && !h.waveRangedTrollBN && !h.waveMammothBN && !h.waveStone && h.actionKind === 'bite' && h.actionAnim > 0); let best = null, bn = 0; for (const a of s) { const n = s.filter(b => Math.hypot(b.x - a.x, b.y - a.y) < 40).length; if (n > bn) { bn = n; best = a; } } return best ? [best.x, best.y, bn] : null; })()""")
        if c and (not best or c[2] > best[2]): best = c
        if best and best[2] >= 5: break
    print('slime cluster', best, r)
    if best:
        await H.js("__h.cam(%f, %f, 1.6)" % (best[0], best[1])); await H.wait(1.2); await H.snap('10-slimes')
    while True:
        r = await H.js("__h.ff(10)")
        if r['wave'] >= 8: break
    await H.js("__h.ff(4)")
    await shoot(H, "__h.hostiles().find(h => h.waveBat && (!h.batCargoVisualBN || h.batCargoVisualBN === 'empty'))", '11-bat-empty', 1.5)
    await shoot(H, "previewEngine.game.buildings.find(b => b.airDefenseKindBN === 'antiAir' && __h.hostiles().some(h => (h.waveBat || h.waveGriffinBN) && Math.hypot(h.x - b.x, h.y - b.y) < b.range))", '12-aa', 1.0, 0.3, 5, 0.12)
    for i in range(6):
        r = await H.js("__h.ff(3)")
        p = await H.js("(() => { const b = __h.hostiles().find(h => h.waveBat && h.batCargoVisualBN && h.batCargoVisualBN !== 'empty'); return b ? [b.x, b.y] : null })()")
        if p: break
    if p:
        await H.js("__h.cam(%f, %f, 1.5)" % (p[0], p[1])); await H.wait(0.5); await H.snap('13-bat-carry')
    print(await H.js("JSON.stringify(window.aaShellR79PF2 && window.aaShellR79PF2.audit)"))
