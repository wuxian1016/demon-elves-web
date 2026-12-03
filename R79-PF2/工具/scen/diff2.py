async def scenario(page, H):
    await H.js("""(() => { const g = previewEngine.game; let v = g.trollDifficulty; window.__dl = []; Object.defineProperty(g, 'trollDifficulty', { configurable: true, get() { return v; }, set(x) { if (x !== v) window.__dl.push(x + ' <- ' + v + ' @ ' + (new Error().stack || '').split('\\n').slice(2, 7).join(' | ')); v = x; } }); })()""")
    await H.start(1, 'easy')
    for l in await H.js("window.__dl"): print(l[:900])
