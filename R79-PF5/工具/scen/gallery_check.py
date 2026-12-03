# galshot2.py <url> <outdir>: 美术馆动画检查（手机 390×844×3、电脑 1280×900）
import sys, asyncio, json
from playwright.async_api import async_playwright
URL, OUT = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', headless=True)
        res = {}
        for name, vw, vh, dpr in [('phone', 390, 844, 3), ('desk', 1280, 900, 1)]:
            pg = await b.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr)
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
            await pg.goto(URL); await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f'{OUT}/{name}-top.png')
            info = await pg.evaluate('''() => ({cards: document.querySelectorAll('.card').length, strips: document.querySelectorAll('#halls img.strip').length,
               docW: document.documentElement.scrollWidth, winW: innerWidth, lb: getComputedStyle(document.getElementById('lb')).display})''')
            await pg.evaluate("document.getElementById('hall-1').scrollIntoView()"); await pg.wait_for_timeout(600)
            # 动画在走：隔一段时间采样可见帧条的 object-position
            samp = []
            for i in range(8):
                samp.append(await pg.evaluate("[...document.querySelectorAll('#halls img.strip')].slice(0,6).map(i=>i.style.objectPosition||'0')"))
                await pg.wait_for_timeout(170)
            info['distinctPositions'] = [len(set(s[j] for s in samp)) for j in range(6)]
            await pg.screenshot(path=f'{OUT}/{name}-fire.png')
            # 打开防空塔 3 级（第 15 张卡片）
            await pg.click('.card >> nth=14'); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'{OUT}/{name}-lb-anim.png')
            info['lbTitle'] = await pg.inner_text('#lb-title')
            info['lbImgBox'] = await pg.evaluate("(() => { const r = document.getElementById('lb-img').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()")
            await pg.click('#a-play'); await pg.wait_for_timeout(200)
            l0 = await pg.inner_text('#a-label'); await pg.click('#a-next'); await pg.wait_for_timeout(150); l1 = await pg.inner_text('#a-label')
            pos1 = await pg.evaluate("document.getElementById('lb-img').style.objectPosition")
            await pg.click('#lb-orig'); await pg.wait_for_timeout(700)
            l2 = await pg.inner_text('#a-label'); pos2 = await pg.evaluate("document.getElementById('lb-img').style.objectPosition")
            await pg.screenshot(path=f'{OUT}/{name}-lb-anim-orig.png')
            info['step'] = [l0, l1, l2, pos1, pos2]
            await pg.click('#lb-new'); await pg.click('#a-slow'); await pg.click('#a-play'); await pg.wait_for_timeout(500)
            info['slowLabel'] = await pg.inner_text('#a-label')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            # 打开一张静态图，确认没有残留帧位置
            await pg.evaluate("document.getElementById('hall-3').scrollIntoView()"); await pg.wait_for_timeout(500)
            await pg.click('#hall-3 .card >> nth=0'); await pg.wait_for_timeout(700)
            info['stillLb'] = await pg.evaluate("(() => { const i = document.getElementById('lb-img'); return [i.className, i.style.objectPosition, getComputedStyle(i).objectFit, document.getElementById('lb-anim').hidden]; })()")
            await pg.screenshot(path=f'{OUT}/{name}-lb-still.png')
            await pg.keyboard.press('Escape')
            await pg.evaluate("document.querySelectorAll('img[loading]').forEach(i=>i.loading='eager')"); await pg.wait_for_timeout(3500)
            info['broken'] = await pg.evaluate("[...document.querySelectorAll('#halls img')].filter(i=>!(i.complete&&i.naturalWidth>0)).map(i=>i.getAttribute('src'))")
            info['errs'] = errs
            res[name] = info
            await pg.close()
        await b.close()
        print(json.dumps(res, ensure_ascii=False, indent=1))
asyncio.run(main())
