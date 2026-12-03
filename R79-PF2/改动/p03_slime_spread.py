# R79-PF2 patch 03: slimes biting the same spot are drawn spread apart (user 2026-12-03: 史莱姆攻击的时候有点叠一块了需要稍微分散一点).
# Render-only, like the existing stone spacing: gameplay x/y, hits, routes and collisions are unchanged; HP bars share the offset.
import sys; sys.path.insert(0, sys.argv[2]); import engine_patch as E
p = sys.argv[1]; s = E.load(p); M = 'network/hostile-visual-spacing.js'
s = E.replace_in(s, M, "function create() {\n  const offsets = new WeakMap(), counts = [];\n  const empty = Object.freeze({x:0,y:0});\n  let stamp = 0;",
"""const GOLDEN = 2.399963229728653, CELL = 48;
const slimeLike = h => !!h && h.waveHound === true && !h.waveStone && !h.waveBat && !h.waveGriffinBN && !h.waveRangedTrollBN && !h.waveMammothBN && !h.dead;
function create() {
  const offsets = new WeakMap(), counts = [];
  const empty = Object.freeze({x:0,y:0});
  let stamp = 0, seq = 0;
  const pts = [], cells = new Map(), pool = [];
  // R79-PF2: separate bunched slimes on screen. Each frame relaxes the previous display offsets
  // (pulled gently back to zero) so slimes never jitter, and caps the shift at about half a body.
  function spread(list) {
    let n = 0;
    for (const h of list) if (slimeLike(h)) pts[n++] = h;
    pts.length = n;
    if (!n) return;
    for (const c of cells.values()) { c.length = 0; pool.push(c); }
    cells.clear();
    for (let i = 0; i < n; i++) {
      const h = pts[i]; let o = offsets.get(h);
      if (!o) { o = {x:0, y:0, stamp:0, tx:0, ty:0, r:13, a:(seq++) * GOLDEN}; offsets.set(h, o); }
      o.r = 13 * (typeof h.slimeVisualScale568 === 'function' ? h.slimeVisualScale568() : 1);
      o.tx = o.x * .9; o.ty = o.y * .9;
      const k = Math.floor(h.x / CELL) * 65536 + Math.floor(h.y / CELL);
      let c = cells.get(k); if (!c) { c = pool.pop() || []; cells.set(k, c); } c.push(i);
    }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
      const a = pts[i], sa = offsets.get(a), cx = Math.floor(a.x / CELL), cy = Math.floor(a.y / CELL);
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
        const c = cells.get(gx * 65536 + gy); if (!c) continue;
        for (const j of c) {
          if (j <= i) continue;
          const b = pts[j], sb = offsets.get(b), want = (sa.r + sb.r) * .82;
          let dx = b.x + sb.tx - a.x - sa.tx, dy = b.y + sb.ty - a.y - sa.ty, d = Math.hypot(dx, dy);
          if (d >= want) continue;
          if (d < .01) { dx = Math.cos(sb.a); dy = Math.sin(sb.a); d = 1; }
          const push = (want - d) / (2 * d);
          sa.tx -= dx * push; sa.ty -= dy * push * .75; sb.tx += dx * push; sb.ty += dy * push * .75;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const o = offsets.get(pts[i]), max = o.r * 1.2, m = Math.hypot(o.tx, o.ty);
      if (m > max) { o.tx *= max / m; o.ty *= max / m; }
      o.x += (o.tx - o.x) * .2; o.y += (o.ty - o.y) * .2;
      if (Math.abs(o.x) < .05 && Math.abs(o.y) < .05) o.x = o.y = 0;
      o.stamp = stamp;
    }
  }""")
s = E.replace_in(s, M, "  function offset(u) {\n    if (!u?.waveStone) return empty;",
"  function offset(u) {\n    if (!u?.waveStone) { if (!slimeLike(u)) return empty; const o = offsets.get(u); return o?.stamp === stamp ? o : empty; }")
s = E.replace_in(s, M, "  return {step,offset};", "  return {step,offset,spread};")
# draw loop: spread slimes each frame and draw any hound with a display offset translated (was stones only)
M2 = 'js/main.js'
s = E.replace_in(s, M2, "hostileSpacingBN.step(showDemonBN?this.troll:null,visibleStoneBN);\nctx.save();ctx.imageSmoothingEnabled=false;\nfor(const h of visibleHounds){\n if(h.waveStone){const o=hostileSpacingBN.offset(h);if(o.x||o.y){ctx.save();ctx.translate(o.x,o.y);try{h.draw(ctx,h.waveHound);}finally{ctx.restore();}continue;}}",
"hostileSpacingBN.step(showDemonBN?this.troll:null,visibleStoneBN);hostileSpacingBN.spread?.(visibleHounds);\nctx.save();ctx.imageSmoothingEnabled=false;\nfor(const h of visibleHounds){\n {const o=hostileSpacingBN.offset(h);if(o.x||o.y){ctx.save();ctx.translate(o.x,o.y);try{h.draw(ctx,h.waveHound);}finally{ctx.restore();}continue;}}")
open(p, 'w', encoding='utf-8').write(s); print('slime spread patched')
