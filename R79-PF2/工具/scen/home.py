async def scenario(page, H):
    await H.wait(1)
    await H.snap('home')
    print(await H.js("JSON.stringify(previewEngine.game.getStartActionButtons().map(b => [b.id, b.x|0, b.y|0, b.w|0, b.h|0]))"))
    print(await H.js("JSON.stringify(Object.getOwnPropertyNames(Object.getPrototypeOf(previewEngine.game)).filter(k => /Buttons$/.test(k)))"))
