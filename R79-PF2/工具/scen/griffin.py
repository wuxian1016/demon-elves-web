import json
# Long fast-forward with 8 computer allies on crazy; logs every griffin wave: roster, HP, strikes and buildings lost to griffins.
HOOK = r'''(() => {
 const g = previewEngine.game, T = previewEngine.runtime.window.originalNetwork627.types; window.__gw = { waves: {}, kills: [], strikes: 0, dmg: 0 };
 const B = T.Building.prototype, td = B.takeDamage;
 B.takeDamage = function (amount, src, ...rest) {
   const before = this.dead, r = td.call(this, amount, src, ...rest);
   if (src && src.waveGriffinBN) { const w = __gw.waves[src.waveNumber] || (__gw.waves[src.waveNumber] = { n: 0, hp: 0, strikes: 0, dmg: 0, lost: 0, lostTypes: {} }); w.strikes++; w.dmg += amount; if (!before && this.dead) { w.lost++; w.lostTypes[this.type] = (w.lostTypes[this.type] || 0) + 1; } }
   return r; };
 const seen = new WeakSet();
 setInterval(() => { for (const h of g.hounds || []) if (h.waveGriffinBN && !seen.has(h)) { seen.add(h); const w = __gw.waves[h.waveNumber] || (__gw.waves[h.waveNumber] = { n: 0, hp: 0, strikes: 0, dmg: 0, lost: 0, lostTypes: {} }); w.n++; w.hp += h.maxHp; } }, 50);
})()'''
async def scenario(page, H):
    await H.start(8)
    await H.js(HOOK)
    last = 0
    while True:
        r = await H.js("__h.ff(20)")
        if r['wave'] // 10 != last // 10: print('at', r, flush=True); last = r['wave']
        if r['wave'] >= 72 or r['state'] not in ('prep', 'hunt'): break
    print('END', r)
    print('GW', await H.js("JSON.stringify(__gw.waves)"))
    print('B', await H.js("JSON.stringify({alive: previewEngine.game.buildings.filter(b => !b.dead).length, troll: [previewEngine.game.troll.evolved, previewEngine.game.troll.dragonEvolved]})"))
