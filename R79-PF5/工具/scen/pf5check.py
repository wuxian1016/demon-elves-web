# R79-PF5: home + in-game UI (should look like R79-PF3) and buildings in context; engine patch audit
import json
async def scenario(page, H):
    await H.wait(1.0); await H.snap('home')
    print('patch', await H.js("JSON.stringify(window.enginePatchAuditR79PF5)"))
    print('uiskin present', await H.js("typeof window.uiSkinR79PF4 + ' ' + typeof window.prepareUiPaletteR79PF4"))
    await H.start(8)
    await H.wait(0.8); await H.snap('hud')
    for i in range(8):
        r = await H.js("__h.ff(15)")
        if r['wave'] >= 4: break
    bs = json.loads(await H.js("""JSON.stringify((() => { const g = previewEngine.game; const by = {};
      for (const b of g.buildings) { if (b.dead) continue; const k = b.ownerSlot ?? 'x'; (by[k] = by[k] || []).push(b); }
      return Object.entries(by).map(([k, L]) => [k, L.length, L.reduce((s, b) => s + b.x, 0) / L.length, L.reduce((s, b) => s + b.y, 0) / L.length]).sort((a, b) => b[1] - a[1]).slice(0, 2); })())"""))
    for i, (k, n, x, y) in enumerate(bs):
        await H.js("__h.cam(%f, %f, 1.0)" % (x, y)); await H.wait(0.8); await H.snap('base%d-z10' % i)
        await H.js("__h.cam(%f, %f, 1.7)" % (x, y)); await H.wait(0.8); await H.snap('base%d-z17' % i)
    print('proj', await H.js("JSON.stringify(window.projArtR79PF4 && window.projArtR79PF4.audit)"))
