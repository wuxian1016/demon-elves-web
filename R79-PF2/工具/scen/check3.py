async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    while True:
        r = await H.js("__h.ff(15)")
        if await H.js("previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).length") >= 3 or r['wave'] >= 9: break
    ex = await H.js("JSON.stringify(previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).slice(0, 3).map(b => [b.x, b.y]))")
    import json; ex = json.loads(ex); print('exchanges', ex)
    # show three levels side by side: upgrade copies visually (level only)
    await H.js("""(() => { const L = previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).slice(0, 3); L.forEach((b, i) => { b.level = i + 1; }); })()""")
    for i, (x, y) in enumerate(ex):
        await H.js("__h.cam(%f, %f, 1.6)" % (x, y)); await H.wait(0.6); await H.snap('30-exchange-L%d' % (i + 1))
    # ghost robot: make one robot tank near the player and convert it
    ok = await H.js("""(() => { const g = previewEngine.game, T = previewEngine.runtime.window.originalNetwork627.types; const R = T.Robot; let t = R ? new R(g.player.x + 70, g.player.y, null) : null; if (t) g.tanks.push(t); if (!t) return 'no tank'; t.isRobot = true; t.ghostMechBN = true; window.__gm = t; return [t.x, t.y]; })()""")
    print('ghost', ok)
    if isinstance(ok, list):
        for i in range(3):
            await H.js("__h.cam(window.__gm.x, window.__gm.y - 30, 2.0)"); await H.wait(0.45); await H.snap('31-ghost-%d' % i)
        await H.js("window.__gm.sideways = true; window.__gm.facing = -1"); await H.wait(0.4); await H.snap('32-ghost-side')
        print(await H.js("JSON.stringify(window.ghostMechFxR79PF2 && window.ghostMechFxR79PF2.audit)"))
