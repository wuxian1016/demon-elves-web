# R79-PF4: buildings in context — several bases after the AI has built for a while (same seeds both builds)
import json
async def scenario(page, H):
    await H.start(8)
    await H.wait(0.5)
    for i in range(8):
        r = await H.js("__h.ff(15)")
        if r['wave'] >= 7: break
    print('state', r)
    bs = json.loads(await H.js("""JSON.stringify((() => { const g = previewEngine.game; const by = {};
      for (const b of g.buildings) { if (b.dead) continue; const k = b.ownerSlot ?? b.owner ?? 'x'; (by[k] = by[k] || []).push(b); }
      return Object.entries(by).map(([k, L]) => [k, L.length, L.reduce((s, b) => s + b.x, 0) / L.length, L.reduce((s, b) => s + b.y, 0) / L.length]).sort((a, b) => b[1] - a[1]).slice(0, 3); })())"""))
    print('bases', bs)
    p = json.loads(await H.js("JSON.stringify([previewEngine.game.player.x, previewEngine.game.player.y])"))
    for i, (k, n, x, y) in enumerate(bs):
        await H.js("__h.cam(%f, %f, 1.0)" % (x, y)); await H.wait(0.8); await H.snap('base%d-z10' % i)
        await H.js("__h.cam(%f, %f, 1.7)" % (x, y)); await H.wait(0.8); await H.snap('base%d-z17' % i)
