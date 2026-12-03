import json
async def focus(H, expr, name, mul=1.0, settle=0.6):
    pos = await H.js("(() => { const e = (%s); return e ? [e.x, e.y] : null })()" % expr)
    if not pos: print('missing', name); return None
    await H.js("__h.cam(%f, %f, %f)" % (pos[0], pos[1], mul))
    await H.wait(settle)
    await H.snap(name)
    return pos
async def scenario(page, H):
    await H.start(8, 'easy')
    await H.wait(1)
    print(await H.js("JSON.stringify(previewEngine.game.buildings.map(b => b.type + ':' + (b.level||0)).reduce((m, k) => (m[k] = (m[k]||0) + 1, m), {}))"))
    # until wave 8 (bats)
    for target in (8, 9):
        while True:
            r = await H.js("__h.ff(20)")
            if r['wave'] >= target or r['state'] not in ('prep', 'hunt'): break
        print('at', r)
        await H.wait(0.2)
        kinds = await H.js("JSON.stringify(__h.hostiles().reduce((m, h) => { const k = h.enemyKind || (h.waveBat ? 'bat' : h.waveGriffinBN ? 'griffin' : 'slime'); m[k] = (m[k]||0) + 1; return m; }, {}))")
        print('hostiles', kinds)
    print(await H.js("JSON.stringify(previewEngine.game.buildings.map(b => b.type + ':' + (b.level||0) + (b.airDefenseKindBN ? '/' + b.airDefenseKindBN : '')).reduce((m, k) => (m[k] = (m[k]||0) + 1, m), {}))"))
