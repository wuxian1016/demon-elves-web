import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', headless=True)
        page = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3)).new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append('pageerror ' + str(e)[:300])); page.on('console', lambda m: errs.append('console ' + m.text[:300]) if m.type in ('error', 'warning') else None)
        await page.goto(sys.argv[1])
        for i in range(30):
            await asyncio.sleep(1)
            st = await page.evaluate("JSON.stringify({state: window.previewEngine && previewEngine.game && previewEngine.game.state, phase: (document.getElementById('load-phase')||{}).textContent, detail: (document.getElementById('load-detail')||{}).textContent, failed: !!(document.getElementById('loading')||{classList:{contains(){return false}}}).classList.contains('failed'), hidden: (document.getElementById('loading')||{}).hidden})")
            if i % 5 == 4 or '"hidden":true' in st: print(i, st[:400])
            if '"hidden":true' in st or '"failed":true' in st: break
        print('\n'.join(errs[:15]))
        await b.close()
asyncio.run(main())
