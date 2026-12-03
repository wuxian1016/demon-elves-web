import asyncio
async def scenario(page, H):
    await H.start(1)
    await H.wait(1.5)
    cdp = await H.ctx.new_cdp_session(page)
    async def touch(t, pts): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    z0 = await H.js("previewEngine.game.zoomMul")
    # two fingers spread apart (zoom in)
    await touch('touchStart', [(1, 150, 420)]); await touch('touchStart', [(1, 150, 420), (2, 240, 420)])
    for k in range(1, 11):
        await touch('touchMove', [(1, 150 - 8 * k, 420), (2, 240 + 8 * k, 420)]); await asyncio.sleep(0.03)
    await touch('touchEnd', [(2, 320, 420)]); await touch('touchEnd', [])
    await asyncio.sleep(0.5)
    z1 = await H.js("previewEngine.game.zoomMul")
    await H.snap('pinch-in')
    # pinch together (zoom out)
    await touch('touchStart', [(1, 100, 420), (2, 300, 420)])
    for k in range(1, 11):
        await touch('touchMove', [(1, 100 + 8 * k, 420), (2, 300 - 8 * k, 420)]); await asyncio.sleep(0.03)
    await touch('touchEnd', [])
    await asyncio.sleep(0.5)
    z2 = await H.js("previewEngine.game.zoomMul")
    # single-finger joystick still moves the elf
    p0 = await H.js("[previewEngine.game.player.x, previewEngine.game.player.y]")
    await touch('touchStart', [(5, 73, 740)]); await touch('touchMove', [(5, 110, 715)]); await asyncio.sleep(1.0); await touch('touchEnd', [])
    p1 = await H.js("[previewEngine.game.player.x, previewEngine.game.player.y]")
    print('zoomMul start %.3f  after spread %.3f  after pinch %.3f' % (z0, z1, z2))
    print('player moved', round(p1[0] - p0[0]), round(p1[1] - p0[1]))
    # mouse wheel / trackpad (ctrl) zoom on desktop
    await page.mouse.move(200, 400)
    for i in range(6): await page.mouse.wheel(0, -40); await asyncio.sleep(0.03)
    await asyncio.sleep(0.4)
    print('after wheel', await H.js("previewEngine.game.zoomMul"))
