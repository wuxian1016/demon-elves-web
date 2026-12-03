async def scenario(page, H):
    print('before', await H.js("[previewEngine.game.trollDifficulty, previewEngine.game.state]"))
    await H.js("previewEngine.game.selectDifficulty('easy')")
    print('after select', await H.js("[previewEngine.game.trollDifficulty]"))
    await H.js("previewEngine.game.toggleAllySlot(0,true)")
    print('after ally', await H.js("[previewEngine.game.trollDifficulty, previewEngine.game.allySlots.filter(Boolean).length]"))
    await H.start(1, 'easy')
    print('in match', await H.js("[previewEngine.game.trollDifficulty]"))
