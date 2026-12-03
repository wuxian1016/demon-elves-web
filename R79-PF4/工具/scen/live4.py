# R79-PF4: real-time projectile look (trails, impacts) + save while a tank shell flies + audit counters
import json, os, sys
sys.path.insert(0, os.environ['PROJSCEN'])
from common import LAB
async def scenario(page, H):
    await H.start(8, 'crazy')
    await H.js(LAB)
    for i in range(30):
        r = await H.js("__h.ff(15)")
        if r['wave'] >= 8: break
    print('state', r)
    p = None
    for tries in range(12):
        p = await H.js("""(() => { const g = previewEngine.game; let best = null, bn = 0;
          for (const b of g.buildings) { if (b.dead || b.airDefenseKindBN || !/^(cannonTower|tower|iceTower|manaTower)$/.test(b.type)) continue; let n = 0;
            for (const h of (g.hounds || [])) if (!h.dead && Math.hypot(h.x - b.x, h.y - b.y) < 420) n++; if (n > bn) { bn = n; best = b; } }
          return best ? [best.x, best.y, bn, best.type] : null; })()""")
        if p and p[2] >= 3: break
        await H.js("__h.ff(4)")
    print('scene', p)
    await H.js("__h.cam(%f, %f, 1.2)" % (p[0], p[1]))
    for k in range(8):
        await H.wait(0.4); await H.snap('live-%d' % k)
    print('draws after live', await H.js("JSON.stringify(window.projArtR79PF4.audit)"))
    # tank shell in flight -> save must succeed (the per-instance draw closure used to make it throw)
    pos = json.loads(await H.js("JSON.stringify([previewEngine.game.player.x, previewEngine.game.player.y])"))
    await H.js("window.__tank = __lab.vehicle('tank', %f, %f)" % (pos[0] - 30, pos[1] + 10))
    res = await H.js("""(async () => { const g = previewEngine.game, T = previewEngine.runtime.window.originalNetwork627.types, tk = window.__tank;
      const tgt = (g.hounds || []).find(h => !h.dead) || g.troll; let n0 = g.projectiles.length; try { tk.launchShell(tgt); } catch (e) { return 'launch failed ' + e; }
      const shells = g.projectiles.filter(p => p.kind === 'tankShell'); const own = shells.filter(p => Object.prototype.hasOwnProperty.call(p, 'draw')).length;
      let ok = null; try { const s = g.serializeProgress ? g.serializeProgress() : null; ok = s ? 'serialized ' + (typeof s === 'string' ? s.length : JSON.stringify(s).length) : 'no serializeProgress'; } catch (e) { ok = 'THROW ' + e; }
      return JSON.stringify({ shells: shells.length, ownDraw: own, save: ok }); })()""")
    print('tank save', res)
    print('audit', await H.js("JSON.stringify(window.projArtR79PF4 && window.projArtR79PF4.audit)"))
    print('palette', await H.js("JSON.stringify(window.uiPaletteAuditR79PF4 && {m: uiPaletteAuditR79PF4.modules, g: uiPaletteAuditR79PF4.global, s: uiPaletteAuditR79PF4.scoped, miss: uiPaletteAuditR79PF4.scopedMissed, hooks: uiPaletteAuditR79PF4.hooks, err: uiPaletteAuditR79PF4.errors})"))
