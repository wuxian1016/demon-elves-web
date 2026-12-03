# galshot3.py <url> <outdir>: 美术馆全面检查（建筑动画、角色动画、静态图），手机 390×844×3、电脑 1280×900
import sys, asyncio, json
from playwright.async_api import async_playwright
URL, OUT = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', headless=True)
        res = {}
        for name, vw, vh, dpr in [('phone', 390, 844, 3), ('desk', 1280, 900, 1)]:
            pg = await b.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=dpr)
            errs, bad = [], []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
            pg.on('response', lambda r: bad.append('%d %s' % (r.status, r.url)) if r.status >= 400 else None)
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            info = await pg.evaluate('''() => ({cards: document.querySelectorAll('.card').length, sprites: document.querySelectorAll('#halls .sprite').length,
               strips: document.querySelectorAll('#halls img.strip').length, halls: [...document.querySelectorAll('section.hall h2')].map(h => h.firstChild.textContent),
               docW: document.documentElement.scrollWidth, winW: innerWidth})''')
            await pg.screenshot(path=f'{OUT}/{name}-top.png')
            await pg.evaluate("document.getElementById('hall-3').scrollIntoView()"); await pg.wait_for_timeout(1500)
            samp = []
            for i in range(8):
                samp.append(await pg.evaluate("[...document.querySelectorAll('#hall-3 .sprite')].slice(0,6).map(s=>s.style.backgroundPosition||'-')"))
                await pg.wait_for_timeout(150)
            info['chrMoving'] = [len(set(s[j] for s in samp)) for j in range(6)]
            info['chrLoaded'] = await pg.evaluate("[...document.querySelectorAll('#hall-3 .sprite')].slice(0,6).map(s=>!!s.style.backgroundImage)")
            await pg.screenshot(path=f'{OUT}/{name}-ally.png')
            # 精灵走路：方向、暂停、逐帧、切原图
            await pg.click('#hall-3 .card >> nth=0'); await pg.wait_for_timeout(900)
            info['lb1'] = await pg.evaluate("(() => { const s = document.getElementById('lb-sprite'), r = s.getBoundingClientRect(); return {title: document.getElementById('lb-title').textContent, dirs: [...document.querySelectorAll('#lb-dirs button')].map(b=>b.textContent), box: [Math.round(r.width), Math.round(r.height)], hiddenImg: document.getElementById('lb-img').hidden}; })()")
            await pg.click('#a-play'); await pg.click('#a-next'); await pg.wait_for_timeout(150)
            l1 = await pg.inner_text('#a-label'); bp1 = await pg.evaluate("document.getElementById('lb-sprite').style.backgroundPosition")
            await pg.click('#lb-orig'); await pg.wait_for_timeout(400)
            l2 = await pg.inner_text('#a-label'); bp2 = await pg.evaluate("document.getElementById('lb-sprite').style.backgroundPosition")
            await pg.click('#lb-dirs button >> nth=1'); await pg.wait_for_timeout(600)
            info['lb1step'] = [l1, bp1, l2, bp2, await pg.inner_text('#lb-title')]
            await pg.screenshot(path=f'{OUT}/{name}-lb-chr.png')
            await pg.click('#lb-new'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            # 龙飞行：新 12 帧、原 6 帧
            k = await pg.evaluate("[...document.querySelectorAll('.card')].findIndex(c => (c.getAttribute('aria-label')||'').startsWith('龙飞行'))")
            await pg.evaluate(f"document.querySelectorAll('.card')[{k}].scrollIntoView({{block:'center'}})"); await pg.wait_for_timeout(400)
            await pg.click(f'.card >> nth={k}'); await pg.wait_for_timeout(700)
            await pg.click('#a-play'); d1 = await pg.inner_text('#a-label'); await pg.click('#lb-orig'); await pg.wait_for_timeout(300); d2 = await pg.inner_text('#a-label')
            await pg.screenshot(path=f'{OUT}/{name}-lb-dragon-orig.png')
            info['dragon'] = [await pg.inner_text('#lb-title'), d1, d2]
            await pg.click('#lb-new'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            # 静态图（经济与生产第 1 张）
            await pg.evaluate("document.getElementById('hall-5').scrollIntoView()"); await pg.wait_for_timeout(500)
            await pg.click('#hall-5 .card >> nth=0'); await pg.wait_for_timeout(600)
            info['still'] = await pg.evaluate("[document.getElementById('lb-img').hidden, document.getElementById('lb-sprite').hidden, document.getElementById('lb-anim').hidden, document.getElementById('lb-dirs').hidden, getComputedStyle(document.getElementById('lb-img')).objectFit]")
            await pg.keyboard.press('Escape')
            # 全部角色帧表都能下载、解码
            info['sheetFail'] = await pg.evaluate('''async () => { const ids = new Set(); document.querySelectorAll('#halls .sprite').forEach(()=>{});
               const D = JSON.parse(document.querySelector('script').textContent.match(/const DATA = (.*);\\n/)[1]);
               D.forEach(s => s.groups.forEach(g => g.items.forEach(it => { if (it.kind === 'chr') Object.values(it.dirs).forEach(q => ids.add(q.id)); })));
               const fails = []; await Promise.all([...ids].map(id => new Promise(r => { const im = new Image(); im.onload = () => r(); im.onerror = () => { fails.push(id); r(); }; im.src = 'chr/' + id + '.webp'; })));
               return [ids.size, fails]; }''')
            await pg.evaluate("document.querySelectorAll('img[loading]').forEach(i=>i.loading='eager')"); await pg.wait_for_timeout(3000)
            info['brokenImgs'] = await pg.evaluate("[...document.querySelectorAll('#halls img')].filter(i=>!(i.complete&&i.naturalWidth>0)).length")
            info['errs'] = errs; info['http'] = bad[:5]
            res[name] = info
            await pg.close()
        await b.close()
        print(json.dumps(res, ensure_ascii=False, indent=1))
asyncio.run(main())
