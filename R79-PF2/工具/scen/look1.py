async def scenario(page, H):
    await H.start()
    await H.wait(2)
    await H.snap('00-start')
    print(await H.js("JSON.stringify({p:[previewEngine.game.player.x|0, previewEngine.game.player.y|0], z: previewEngine.game.zoom(), world:[previewEngine.game.worldW||null, previewEngine.game.worldH||null], b: previewEngine.game.buildings.length})"))
