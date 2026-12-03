# R79-PF3: home label + several timed shots of each exchange level (pick frames where no unit stands in front)
import json
async def scenario(page, H):
    await H.wait(1.0); await H.snap('home')
    await H.start(8)
    await H.wait(0.5)
    while True:
        r = await H.js("__h.ff(15)")
        n = await H.js("previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).length")
        if n >= 3 or r['wave'] >= 9: break
    await H.js("(() => { const L = previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).slice(0, 3); L.forEach((b, i) => { b.level = i + 1; }); })()")
    ex = json.loads(await H.js("JSON.stringify(previewEngine.game.buildings.filter(b => b.type === 'exchange' && !b.dead).slice(0, 3).map(b => [b.x, b.y, b.level]))"))
    print('exchanges', ex)
    for k in range(5):
        for i, (x, y, lv) in enumerate(ex):
            await H.js("__h.cam(%f, %f, 2.2)" % (x, y - 10)); await H.wait(0.5); await H.snap('L%d-z22-%d' % (i + 1, k))
            await H.js("__h.cam(%f, %f, 1.0)" % (x, y)); await H.wait(0.5); await H.snap('L%d-z10-%d' % (i + 1, k))
        await H.js("__h.ff(2.5)")
