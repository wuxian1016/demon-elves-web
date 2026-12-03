import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', headless=True)
        page = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3)).new_page()
        await page.goto(sys.argv[1])
        await page.wait_for_function("window.previewEngine && previewEngine.game && previewEngine.game.state === 'start' && document.getElementById('loading').hidden", timeout=60000)
        xy = await page.evaluate("(() => { const b = previewEngine.game.getStartActionButtons().find(x => x.id === 'startGame'); return [b.x + b.w / 2, b.y + b.h / 2]; })()")
        await page.mouse.click(*xy)
        await page.wait_for_function("window.__r53fp && Object.keys(__r53fp.cand).length >= 16", timeout=120000)
        open(sys.argv[2], 'w').write(await page.evaluate("JSON.stringify(window.__r53fp)"))
        await b.close()
asyncio.run(main())
