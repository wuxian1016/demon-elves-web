import json
async def shoot(H, expr, name, mul=1.0, settle=0.5):
    pos = await H.js("(() => { const e = (%s); return e ? [e.x, e.y] : null })()" % expr)
    if not pos: print('missing', name); return None
    await H.js("__h.cam(%f, %f, %f)" % (pos[0], pos[1], mul))
    await H.wait(settle)
    await H.snap(name)
    return pos
async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    # slimes early: wave 2-3
    while True:
        r = await H.js("__h.ff(10)")
        n = await H.js("__h.hostiles().filter(h => h.waveHound && !h.waveBat && !h.waveGriffinBN && !h.waveRangedTrollBN && !h.waveMammothBN && h.target && Math.hypot(h.target.x-h.x,h.target.y-h.y) < 90).length")
        if n >= 6 or r['wave'] >= 6: break
    print('slime attack wave', r, n)
    await shoot(H, "(() => { const s = __h.hostiles().filter(h => h.waveHound && !h.waveBat && !h.waveGriffinBN && h.target && Math.hypot(h.target.x-h.x,h.target.y-h.y) < 90); return s[0]; })()", '01-slime-attack', 1.4)
    await H.wait(0.3); await H.snap('01b-slime-attack')
    while True:
        r = await H.js("__h.ff(10)")
        if r['wave'] >= 8: break
    await H.js("__h.ff(6)")
    print('bats', r)
    await shoot(H, "__h.hostiles().find(h => h.waveBat)", '02-bat', 1.4)
    await shoot(H, "previewEngine.game.buildings.find(b => b.type === 'exchange')", '03-exchange', 1.4)
    await shoot(H, "previewEngine.game.buildings.find(b => b.airDefenseKindBN === 'antiAir')", '04-antiair', 1.2)
    await H.wait(0.25); await H.snap('04b-antiair'); await H.wait(0.25); await H.snap('04c-antiair')
    print(await H.js("JSON.stringify(previewEngine.game.buildings.filter(b => b.type === 'exchange').map(b => [b.level, b.ownerSlot, Math.round(b.x), Math.round(b.y)]))"))
