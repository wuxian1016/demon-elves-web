import asyncio, sys, time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', headless=True)
        page = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3)).new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append('pageerror ' + str(e)[:400])); page.on('console', lambda m: errs.append('console ' + m.text[:400]) if m.type in ('error',) else None)
        await page.goto(sys.argv[1])
        await page.wait_for_function("window.previewEngine && previewEngine.game && previewEngine.game.state === 'start' && document.getElementById('loading').hidden", timeout=60000)
        xy = await page.evaluate("(() => { const b = previewEngine.game.getStartActionButtons().find(x => x.id === 'startGame'); return [b.x + b.w / 2, b.y + b.h / 2]; })()")
        t0 = time.time(); await page.mouse.click(*xy)
        for i in range(90):
            await asyncio.sleep(1)
            st = await page.evaluate("JSON.stringify({state: previewEngine.game.state, rs: !!previewEngine.game.roundStarting, phase: (document.getElementById('load-phase')||{}).textContent, detail: (document.getElementById('load-detail')||{}).textContent, failed: document.getElementById('loading').classList.contains('failed'), bar: (document.getElementById('load-bar')||{}).value})")
            if i % 5 == 0: print(round(time.time() - t0), st[:500], flush=True)
            if '"failed":true' in st or ('"rs":false' in st and ('"state":"prep"' in st or '"state":"hunt"' in st)): print('END', st[:600]); break
        print(await page.evaluate("JSON.stringify({guard: window.loadGuardR70 && (window.loadGuardR70.snapshot ? window.loadGuardR70.snapshot() : Object.keys(window.loadGuardR70)), hist: (window.webLoadProgress && webLoadProgress.history || []).slice(-8)})"))
        print('\n'.join(errs[:20]))
        await b.close()
asyncio.run(main())
