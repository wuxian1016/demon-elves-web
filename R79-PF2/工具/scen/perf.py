import json
# A/B in one match: the uniform-smoothing rule on vs off, alternating every 3 s on the same busy scene; reports game draw() ms/frame
async def scenario(page, H):
    await H.start(8)
    await H.js("__h.ff(780)")
    p = await H.js("""(() => { const g = previewEngine.game, z = g.zoom(), vw = innerWidth / z, vh = innerHeight / z; const pts = [...(g.hounds || []).filter(h => !h.dead), ...g.buildings.filter(b => !b.dead)]; let best = null, bn = -1; for (let k = 0; k < pts.length; k += Math.max(1, Math.floor(pts.length / 80))) { const c0 = pts[k]; let n0 = 0; for (const q of pts) if (Math.abs(q.x - c0.x) < vw / 2 && Math.abs(q.y - c0.y) < vh / 2) n0++; if (n0 > bn) { bn = n0; best = c0; } } return [best.x, best.y, bn]; })()""")
    print('scene', p)
    await H.js("__h.cam(%f, %f, 0)" % (p[0], p[1]))
    await H.js("""(() => { const g = previewEngine.game, d0 = g.draw; window.__pd = { on: [], off: [] }; g.draw = function (...a) { const t = performance.now(); try { return d0.apply(this, a); } finally { (window.artSmoothOffR79PF2 ? __pd.off : __pd.on).push(performance.now() - t); } }; })()""")
    for i in range(8):
        await H.js("window.artSmoothOffR79PF2 = %s" % ('true' if i % 2 else 'false'))
        await H.wait(3)
    r = await H.js("""(() => { const f = a => { const s = a.slice(30).sort((x, y) => x - y); return { n: s.length, mean: +(s.reduce((u, v) => u + v, 0) / s.length).toFixed(2), p50: +s[Math.floor(s.length * .5)].toFixed(2), p95: +s[Math.floor(s.length * .95)].toFixed(2) }; }; return JSON.stringify({ on: f(__pd.on), off: f(__pd.off) }); })()""")
    print('draw ms', r)
