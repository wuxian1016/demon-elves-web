# R79-PF4: lakes in game (default zoom and close), new art. Waits out the opening intro/cutaway, then pins the camera.
import json, os
LAKES = json.load(open(os.environ['LAKES']))
async def scenario(page, H):
    await H.start(8)
    await H.js("__h.ff(20)")
    await H.wait(1.0)
    await H.js("(() => { const g = previewEngine.game; g.fogEnabled = false; if (g.endlessOpeningIntro) g.endlessOpeningIntro = null; })()")
    for i in (0, 3, 5):
        L = LAKES[i]
        for zm, dy, name in ((0.5, 0, 'normal'), (1.0, L['ry'] * .5, 'south-x1.0')):
            for k in range(3):
                await H.js("__h.cam(%f, %f, %f)" % (L['x'], L['y'] + dy, zm)); await H.wait(0.7)
            await H.snap('lake%d-%s' % (i, name))
