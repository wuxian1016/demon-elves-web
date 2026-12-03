import json
async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    await H.js("__h.ff(200)")
    r = await H.js("(() => { const t = previewEngine.game.troll; t.evolve(); t.syncEvolutionHealth && t.syncEvolutionHealth(); const ok = t.evolveDragon(1e9); return [ok, t.dragonEvolved]; })()")
    print('evolve', r)
    shots = 0
    for i in range(60):
        await H.js("__h.ff(0.5)")
        p = await H.js("(() => { const t = previewEngine.game.troll; return t && !t.dead ? [t.x, t.y, t.actionKind, t.actionAnim > 0, !!t.sideways, t.facingV, t.moving] : null })()")
        if not p: continue
        await H.js("__h.cam(%f, %f, 1.3)" % (p[0], p[1] - 60))
        await H.wait(0.12)
        if i % 4 == 0 or (p[3] and shots < 14):
            await H.snap('40-dragon-%02d' % i); shots += 1
    a1 = await H.js("JSON.stringify((() => { const s = previewEngine.recoveredDragonSideR2.audit.frames, f = previewEngine.recoveredDragonFrontBackR3.audit.frames; const c = {}; for (const x of [...s, ...f]) { const k = (x.dir) + ':' + x.state + ':' + x.index; c[k] = (c[k] || 0) + 1; } return { n: s.length + f.length, keys: Object.keys(c).sort() }; })())")
    print(a1[:3000])
