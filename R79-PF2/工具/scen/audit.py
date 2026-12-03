import json, os
INJ = r'''
(() => {
 const tag = new WeakMap(); window.__tag = tag;
 const L = window.loadSprite; window.loadSprite = p => L(p).then(im => { if (im && typeof im === 'object') tag.set(im, p); return im; });
 const st = new Map(); window.__st = st; window.__phase = 'prep';
 const D = CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
  try {
   if (this.canvas && this.canvas.id === 'game' && im) {
    let key = tag.get(im) || (im.src && !String(im.src).startsWith('blob:') ? String(im.src).replace(location.origin, '') : null) || ((im instanceof HTMLCanvasElement ? 'canvas:' : 'img:') + (im.width || 0) + 'x' + (im.height || 0));
    const t = this.getTransform(), sy = Math.hypot(t.c, t.d);
    let sh, dh;
    if (a.length === 2) { sh = im.height; dh = sh; } else if (a.length === 4) { sh = im.height; dh = a[3]; } else { sh = a[3]; dh = a[7]; }
    const dev = Math.abs(dh * sy), dens = dev > 0 ? sh / dev : 0;
    let r = st.get(key); if (!r) st.set(key, r = { n: 0, d: [], sm: {}, w: im.width, h: im.height, ph: {} });
    r.n++; if (r.d.length < 400 && dev > 2) r.d.push(+dens.toFixed(3));
    const s = (this.imageSmoothingEnabled ? 'on' : 'off') + ':' + this.imageSmoothingQuality; r.sm[s] = (r.sm[s] || 0) + 1; r.ph[window.__phase] = 1;
   }
  } catch (e) {}
  return D.call(this, im, ...a);
 };
})();
'''
DUMP = r'''JSON.stringify([...__st.entries()].map(([k, r]) => { const d = r.d.slice().sort((x, y) => x - y); return [k, r.n, r.w, r.h, d.length ? d[Math.floor(d.length / 2)] : null, d.length ? d[0] : null, r.sm, Object.keys(r.ph)]; }))'''
BUSY = r'''(() => { const g = previewEngine.game, z = g.zoom(), vw = innerWidth / z, vh = innerHeight / z; const pts = []; for (const h of g.hounds || []) if (!h.dead) pts.push(h); if (g.troll && !g.troll.dead) pts.push(g.troll); let best = null, bn = -1; for (let k = 0; k < pts.length; k += Math.max(1, Math.floor(pts.length / 60))) { const c0 = pts[k]; let n0 = 0; for (const p of pts) if (Math.abs(p.x - c0.x) < vw / 2 && Math.abs(p.y - c0.y) < vh / 2) n0++; if (n0 > bn) { bn = n0; best = c0; } } return best ? [best.x, best.y, bn] : null; })()'''
async def look(H, phase, n=3):
    await H.js("window.__phase = %s" % json.dumps(phase))
    for i in range(n):
        p = await H.js(BUSY)
        if p: await H.js("__h.cam(%f, %f, 0)" % (p[0], p[1]))
        await H.wait(0.8)
    # buildings of every ally
    for i in range(0, 9):
        p = await H.js("(() => { const b = previewEngine.game.buildings.filter(b => !b.dead)[%d * 7 %% Math.max(1, previewEngine.game.buildings.length)]; return b ? [b.x, b.y] : null; })()" % i)
        if p: await H.js("__h.cam(%f, %f, 0)" % (p[0], p[1])); await H.wait(0.35)
async def scenario(page, H):
    await H.js(INJ)
    await H.start(8)
    await H.wait(1)
    await look(H, 'prep')
    for target in [3, 6, 7, 8, 9, 12, 16, 18, 19, 26, 29, 36, 39, 46, 49, 56, 59]:
        while True:
            r = await H.js("__h.ff(15)")
            if r['wave'] >= target or r['state'] not in ('prep', 'hunt'): break
        print('wave', r, flush=True)
        await look(H, 'w%d' % target, 2)
        if target == 59: break
    print('dragon', await H.js("[previewEngine.game.troll && previewEngine.game.troll.dragonEvolved, previewEngine.game.troll && previewEngine.game.troll.evolved]"))
    p = await H.js("(() => { const t = previewEngine.game.troll; return t ? [t.x, t.y] : null })()")
    if p:
        await H.js("window.__phase = 'dragon'")
        for i in range(6):
            p = await H.js("(() => { const t = previewEngine.game.troll; return t ? [t.x, t.y] : null })()")
            await H.js("__h.cam(%f, %f, 0)" % (p[0], p[1])); await H.wait(0.7)
    data = await H.js(DUMP)
    open(os.environ.get('AUDIT_OUT', 'audit.json'), 'w').write(data)
    print('entries', len(json.loads(data)))
