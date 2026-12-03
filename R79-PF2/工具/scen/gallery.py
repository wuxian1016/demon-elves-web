# Same moments in both builds: units of each family close up (zoomMul 1.6) for before/after comparison
TARGETS = [(6, 'mammoth', "h => h.waveMammothBN"), (7, 'ranged', "h => h.waveRangedTrollBN"), (8, 'bat', "h => h.waveBat"), (9, 'griffin', "h => h.waveGriffinBN"), (10, 'stone', "h => h.waveStone"), (12, 'slime', "h => h.waveHound && !h.waveBat && !h.waveGriffinBN && !h.waveRangedTrollBN && !h.waveMammothBN && !h.waveStone")]
async def scenario(page, H):
    await H.start(8)
    await H.js("Math.random = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })()")
    for wave, name, pred in TARGETS:
        while True:
            r = await H.js("__h.ff(5)")
            if r['wave'] >= wave or r['state'] not in ('prep', 'hunt'): break
        for k in range(20):
            p = await H.js("(() => { const h = __h.hostiles().find(%s); return h ? [h.x, h.y] : null })()" % pred)
            if p: break
            await H.js("__h.ff(1)")
        if not p: print('missing', name); continue
        await H.js("__h.cam(%f, %f, 1.6)" % (p[0], p[1] - 30)); await H.wait(0.6)
        await H.snap('g-%s' % name)
    # player elf + worker walking close up
    p = await H.js("[previewEngine.game.player.x, previewEngine.game.player.y]")
    await H.js("__h.cam(%f, %f, 1.8)" % (p[0], p[1] - 30)); await H.wait(0.5); await H.snap('g-elf')
