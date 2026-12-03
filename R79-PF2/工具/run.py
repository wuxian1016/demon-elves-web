# Headless Chrome scenario runner for the R79 web build.
# usage: run.py <base_url> <scenario.py> <outdir> [vp=390x844x3] [allies=8] [diff=easy]
# scenario.py defines: async def scenario(page, H)  where H has helpers: js(expr), snap(name, crop=None), wait(sec)
import asyncio, sys, os, json, base64, importlib.util, time
from playwright.async_api import async_playwright
BASE, SCEN, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
VP = (sys.argv[4] if len(sys.argv) > 4 else '390x844x3').split('x'); W, H_, DPR = int(VP[0]), int(VP[1]), float(VP[2])
ALLIES = int(sys.argv[5]) if len(sys.argv) > 5 else 8
DIFF = sys.argv[6] if len(sys.argv) > 6 else 'easy'
os.makedirs(OUT, exist_ok=True)
HELP = r'''
window.__h = (() => {
  const W = window, sleep = ms => new Promise(r => setTimeout(r, ms));
  const g = () => W.previewEngine.game;
  return {
    sleep,
    keepAlive() { const p = g().player; if (p && !p.__imm) { try { Object.defineProperty(p, 'dead', { configurable: true, get: () => false, set: () => {} }); p.__imm = 1; } catch (_) {} } if (p) { p.hp = p.maxHp; p.invincibleTime = 1e9; p.downedTimer = 30000; } },
    async ff(sec, immortal = true) { const G = g(), steps = Math.round(sec * 60); for (let i = 0; i < steps; i++) { if (immortal) this.keepAlive(); if (!G.robotGuideBN?.combatPaused?.()) { G.update(1000 / 60); if (G.state !== 'start') G.updateCamera(); } if (i % 60 === 59) await sleep(0); if (G.state !== 'prep' && G.state !== 'hunt') break; } return { wave: G.waveNumber, state: G.state, hunt: Math.round(G.huntElapsed || 0) }; },
    cam(x, y, mul) { const G = g(); if (mul) G.setZoomMul(mul); G.manualCamera394 = true; const z = G.zoom(); const fo = G.cameraFollow; if (fo) { fo.x = x - innerWidth / z / 2; fo.y = y - innerHeight / z / 2; } G.camera.x = x - innerWidth / z / 2; G.camera.y = y - innerHeight / z / 2; },
    hostiles() { return (g().hounds || []).filter(h => !h.dead); },
  };
})();
'''
async def main():
    spec = importlib.util.spec_from_file_location('scen', SCEN); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', headless=True, args=['--autoplay-policy=no-user-gesture-required', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': W, 'height': H_}, device_scale_factor=DPR, has_touch=True, is_mobile=W < 700,
                                  user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' if W < 700 else None)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('pageerror ' + str(e)[:300]))
        page.on('console', lambda m: errs.append('console ' + m.text[:300]) if m.type == 'error' else None)
        page.on('response', lambda r: errs.append('HTTP %d %s' % (r.status, r.url)) if r.status >= 400 else None)
        t0 = time.time()
        await page.goto(BASE + (mod.QS if hasattr(mod, 'QS') else ''))
        await page.wait_for_function("window.previewEngine && previewEngine.game && previewEngine.game.state === 'start' && document.getElementById('loading') && document.getElementById('loading').hidden", timeout=180000)
        await page.evaluate(HELP)
        class Hx:
            async def js(self, e): return await page.evaluate(e)
            async def wait(self, s): await asyncio.sleep(s)
            async def snap(self, name, crop=None):
                path = os.path.join(OUT, name + '.png')
                if crop: await page.screenshot(path=path, clip={'x': crop[0], 'y': crop[1], 'width': crop[2], 'height': crop[3]})
                else: await page.screenshot(path=path)
                return path
            async def canvas(self, name, crop=None):
                # full-resolution canvas pixels; crop is in CSS px
                d = await page.evaluate('''(crop) => { const c = previewEngine.game.canvas; let src = c; if (crop) { const k = c.width / innerWidth; const o = document.createElement('canvas'); o.width = Math.round(crop[2] * k); o.height = Math.round(crop[3] * k); o.getContext('2d').drawImage(c, crop[0] * k, crop[1] * k, o.width, o.height, 0, 0, o.width, o.height); src = o; } return src.toDataURL('image/png'); }''', crop)
                path = os.path.join(OUT, name + '.png'); open(path, 'wb').write(base64.b64decode(d.split(',')[1])); return path
            async def start(self, allies=ALLIES, diff=DIFF):
                await page.evaluate('''([n, d]) => { const g = previewEngine.game; for (let i = 0; i < 8; i++) { const want = i < n; if (!!g.allySlots[i] !== want) g.toggleAllySlot(i, want); } if (d) { if (g.selectDifficulty) g.selectDifficulty(d); g.trollDifficulty = d; } }''', [allies, diff])
                await asyncio.sleep(0.3)
                xy = await page.evaluate("(() => { const b = previewEngine.game.getStartActionButtons().find(x => x.id === 'startGame'); return [b.x + b.w / 2, b.y + b.h / 2]; })()")
                await page.mouse.click(xy[0], xy[1])
                await page.wait_for_function("(() => { const g = previewEngine.game; return (g.state === 'prep' || g.state === 'hunt') && !g.roundStarting && !g.roundLoading591; })()", timeout=600000)
                print('match at %.1fs' % (time.time() - t0), await page.evaluate('[previewEngine.game.trollDifficulty, previewEngine.game.allySlots.filter(Boolean).length, previewEngine.game.zoom(), previewEngine.game.zoomMul]'), flush=True)
        hx = Hx(); hx.page = page; hx.ctx = ctx
        try:
            await mod.scenario(page, hx)
        finally:
            print('errors', json.dumps(errs[:30], ensure_ascii=False), flush=True)
            await b.close()
asyncio.run(main())
