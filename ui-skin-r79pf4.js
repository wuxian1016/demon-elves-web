/* R79-PF4 UI skin: matte painted wood / antique brass / parchment to match the R79-PF4 buildings.
   1) prepareUiPaletteR79PF4(ENGINE_MODULES) runs before the engine is required: it swaps the cold UI colour literals
      (ink-green panels, neon green / teal buttons, cyan arcs, blue prep tint, black mono labels...) for the warm palette,
      in the module source text, so there is no per-frame cost. Hit areas and layouts are untouched.
   2) globalThis.uiSkinR79PF4 gives the shared panel frame a wood-board body and the panel buttons an enamel sheen
      and brass edge (hooks injected at the top of paintUiFrame588 / uiButton504 / drawPressedButton).
   globalThis.r79pf4Off=true falls back to the native drawing (A/B measurements). Nothing here throws: a missing
   anchor is recorded in the audit and simply leaves that piece of the old look. */
(function (G) {
  const DATA = {"global": [["#09a650", "#5e7d37"], ["#284554", "#45596b"], ["#24473a", "#4b3626"], ["#984740", "#8e3d2c"], ["#96700E", "#8f6f34"], ["#555B60", "#6b645a"], ["#b6d4a5", "#d4c08a"], ["#738d97", "#a08a5c"], ["#70501e", "#4a3418"], ["#dab45e", "#b8924a"], ["#f3d991", "#dcc58d"], ["rgba(8,26,22,.68)", "rgba(46,32,22,.90)"], ["#54e3ff", "#e2bf72"], ["#102a32", "#2b1e14"], ["rgba(5,14,22,.72)", "rgba(24,16,9,.70)"], ["#315b43", "#5a6e36"], ["#669778", "#7d9450"], ["#4c6058", "#5a5248"], ["#152D39", "#2c2219"], ["rgba(17,39,31,.90)", "rgba(44,31,21,.92)"], ["rgba(17,39,31,.94)", "rgba(44,31,21,.94)"], ["rgba(17,44,36,.86)", "rgba(46,33,22,.88)"], ["#7BA793", "#b8924a"], ["rgba(10,33,21,.64)", "rgba(40,28,18,.74)"], ["rgba(129,226,166,.70)", "rgba(214,184,120,.78)"], ["#F0FFF0", "#f6ecd2"], ["rgba(8,21,17,.90)", "rgba(40,28,19,.90)"], ["rgba(8,21,17,.92)", "rgba(40,28,19,.92)"], ["rgba(8,30,23,.78)", "rgba(42,30,20,.82)"], ["rgba(5,35,26,.94)", "rgba(44,31,21,.95)"], ["rgba(4,15,10,.5)", "rgba(20,13,7,.5)"], ["rgba(4,15,10,.6)", "rgba(20,13,7,.6)"], ["rgba(4,15,10,.45)", "rgba(20,13,7,.45)"], ["rgba(129, 212, 250, 0.15)", "rgba(255, 226, 170, 0.08)"], ["rgba(25,56,45,.38)", "rgba(44,30,20,.40)"], ["rgba(27,47,51,.96)", "rgba(44,31,21,.96)"], ["rgba(24,47,28,.94)", "rgba(46,34,22,.94)"], ["rgba(25,39,39,.97)", "rgba(44,31,21,.97)"], ["#203B31", "#3a2c1f"], ["#294252", "#4a3a2a"], ["#317351", "#5e7d37"], ["#9D433B", "#8e3d2c"], ["#B4D9AA", "#d4c08a"], ["#71868F", "#9c8458"], ["#329460", "#5e7d37"], ["#3B829C", "#45596b"], ["#298453", "#5e7d37"], ["#62686A", "#6b645a"], ["#58bfb1", "#4f8a80"], ["#79cbbc", "#6a9a86"], ["#8f7850", "#7a6448"], ["#72B8AC", "#5a8f86"], ["#E7CA83", "#d6bb7c"], ["#D9B368", "#c3a160"], ["#BE984F", "#9f7d42"], ["#fff2b6", "#efdcab"], ["#edc879", "#cfae6a"], ["#ad752d", "#8f6430"], ["#f4d68d", "#dcc58d"], ["#93612b", "#7a5428"], ["#19c878", "#7d9a4a"], ["#617978", "#6f6253"], ["#29454b", "#45596b"], ["#64f08e", "#8fd06a"], ["#c3ffd0", "#e4f2c4"], ["rgba(89,253,140,.52)", "rgba(170,220,110,.45)"], ["#1c3424", "#2a1d14"], ["#102619", "#2a1d14"], ["rgba(20, 20, 20, 0.72)", "rgba(44, 30, 19, 0.80)"], ["rgba(5,17,20,.58)", "rgba(30,20,12,.58)"], ["rgba(5,17,20,.49)", "rgba(30,20,12,.49)"], ["rgba(5,17,20,.18)", "rgba(30,20,12,.18)"], ["rgba(5,17,20,0)", "rgba(30,20,12,0)"]], "scoped": [["js/main.js", "yer.gold)}`,'#90A4AE');}\nc.restor", "yer.gold)}`,'#b9ab8e');}\nc.restor"], ["js/main.js", "erif',color:'#B0BEC5',x:landscape", "erif',color:'#d6c9aa',x:landscape"], ["js/main.js", "evel+1} 后：`,'#E0E0E0');for(const ", "evel+1} 后：`,'#efe4cb');for(const "], ["js/main.js", "(text,color='#A5D6A7',bold=false)", "(text,color='#c8d79a',bold=false)"], ["js/main.js", "不变，仅超出部分缓冲','#90A4AE');}else if(b", "不变，仅超出部分缓冲','#b9ab8e');}else if(b"], ["js/main.js", "缓冲，两系取高不叠加','#90A4AE');add(`装甲 Lv", "缓冲，两系取高不叠加','#b9ab8e');add(`装甲 Lv"], ["js/main.js", "喷火专门清理史莱姆群','#90A4AE');add('普攻、重炮", "喷火专门清理史莱姆群','#b9ab8e');add('普攻、重炮"], ["js/main.js", "2→1秒，无时间门槛','#90A4AE');add(`超级：普攻", "2→1秒，无时间门槛','#b9ab8e');add(`超级：普攻"], ["js/main.js", "_CD/1000}秒`,'#90A4AE');}else if(f", "_CD/1000}秒`,'#b9ab8e');}else if(f"], ["js/main.js", "和模块，不额外强化。','#90A4AE');}\nif(resea", "和模块，不额外强化。','#b9ab8e');}\nif(resea"], ["js/main.js", "yer.gold)}`,'#90A4AE');const c=th", "yer.gold)}`,'#b9ab8e');const c=th"], ["js/main.js", "erif',color:'#B0BEC5',align:'left", "erif',color:'#d6c9aa',align:'left"], ["js/main.js", " · 机器人原值继承','#E0E0E0');add(`护甲 Lv", " · 机器人原值继承','#efe4cb');add(`护甲 Lv"], ["js/main.js", "· 叠加坦克继承属性','#E0E0E0');add('重击：固定", "· 叠加坦克继承属性','#efe4cb');add('重击：固定"], ["js/main.js", "(text,color='#A5D6A7')=>lines.pus", "(text,color='#c8d79a')=>lines.pus"], ["js/main.js", ")?'#FF8A65':'#80DEEA');const land", ")?'#FF8A65':'#e3cf98');const land"], ["js/main.js", "x sans-serif';ctx.fillStyle='#90A4AE';drawDisplayText(ctx,`现有 金${", "x sans-serif';ctx.fillStyle='#b9ab8e';drawDisplayText(ctx,`现有 金${"], ["js/main.js", "y+=19;ctx.fillStyle='#90A4AE';drawDisplayText(ctx", "y+=19;ctx.fillStyle='#b9ab8e';drawDisplayText(ctx"], ["js/main.js", "x sans-serif';ctx.fillStyle='#90A4AE';drawDisplayText(ctx,this.ro", "x sans-serif';ctx.fillStyle='#b9ab8e';drawDisplayText(ctx,this.ro"], ["js/main.js", "x sans-serif';ctx.fillStyle='#90A4AE';drawDisplayText(ctx,`现有 木${", "x sans-serif';ctx.fillStyle='#b9ab8e';drawDisplayText(ctx,`现有 木${"], ["js/main.js", "y+42);ctx.fillStyle='#B0BEC5';ctx.font='13px sans", "y+42);ctx.fillStyle='#d6c9aa';ctx.font='13px sans"], ["js/main.js", "',12);ctx.fillStyle='#B0BEC5';ctx.font='12px sans", "',12);ctx.fillStyle='#d6c9aa';ctx.font='12px sans"], ["js/main.js", "==='tankLab'){ctx.fillStyle='#E0E0E0';ctx.font='14px sans-serif';", "==='tankLab'){ctx.fillStyle='#efe4cb';ctx.font='14px sans-serif';"], ["js/main.js", "ory'){ctx.fillStyle='#E0E0E0';ctx.font='14px sans", "ory'){ctx.fillStyle='#efe4cb';ctx.font='14px sans"], ["js/main.js", "=='robotLab'){ctx.fillStyle='#E0E0E0';ctx.font='14px sans-serif';", "=='robotLab'){ctx.fillStyle='#efe4cb';ctx.font='14px sans-serif';"], ["js/main.js", " else{ctx.fillStyle='#E0E0E0';ctx.font='14px sans", " else{ctx.fillStyle='#efe4cb';ctx.font='14px sans"], ["js/main.js", "x sans-serif';ctx.fillStyle='#A5D6A7';drawDisplayText(ctx,`护甲 Lv$", "x sans-serif';ctx.fillStyle='#c8d79a';drawDisplayText(ctx,`护甲 Lv$"], ["js/main.js", "ey(unlocked?'#A5D6A7':'#FFCC80');", "ey(unlocked?'#c8d79a':'#FFCC80');"], ["js/main.js", "Slot);ctx.fillStyle='#A5D6A7';drawDisplayText(ctx", "Slot);ctx.fillStyle='#c8d79a';drawDisplayText(ctx"], ["js/main.js", "x sans-serif';ctx.fillStyle='#A5D6A7';drawDisplayText(ctx,`装甲 Lv$", "x sans-serif';ctx.fillStyle='#c8d79a';drawDisplayText(ctx,`装甲 Lv$"], ["js/main.js", "x.fillStyle='#A5D6A7';for(const l", "x.fillStyle='#c8d79a';for(const l"], ["js/main.js", "p?'#FF8A65':'#A5D6A7');const p=L.", "p?'#FF8A65':'#c8d79a');const p=L."], ["js/main.js", "x.fillStyle='#90A4AE';ctx.font='1", "x.fillStyle='#b9ab8e';ctx.font='1"], ["js/main.js", "able?'#FFF':'#90A4AE');ctx.font=n", "able?'#FFF':'#b9ab8e');ctx.font=n"], ["js/main.js", "L.maxScroll?'#90A4AE':'#607D8B';d", "L.maxScroll?'#b9ab8e':'#607D8B';d"], ["js/main.js", "e?'#CFD8DC':'#B0BEC5';drawDisplay", "e?'#CFD8DC':'#d6c9aa';drawDisplay"], ["js/main.js", "e?'#CFD8DC':'#B0BEC5';for(let i=0", "e?'#CFD8DC':'#d6c9aa';for(let i=0"], ["js/main.js", ":'#FFD180'):'#CFD8DC';drawDisplay", ":'#FFD180'):'#e8dec6';drawDisplay"], ["js/main.js", "tyle=usable?'#CFD8DC':'#B0BEC5';d", "tyle=usable?'#e8dec6':'#B0BEC5';d"], ["js/main.js", "tyle=usable?'#CFD8DC':'#B0BEC5';f", "tyle=usable?'#e8dec6':'#B0BEC5';f"], ["js/main.js", "c.fillStyle='#B0BEC5';drawDisplay", "c.fillStyle='#d6c9aa';drawDisplay"], ["js/main.js", "c.fillStyle='#CFD8DC';drawDisplay", "c.fillStyle='#e8dec6';drawDisplay"], ["js/main.js", "c.fillStyle='#CFD8DC';c.font='12p", "c.fillStyle='#e8dec6';c.font='12p"], ["js/main.js", "c.fillStyle='#CFD8DC';c.font=`${1", "c.fillStyle='#e8dec6';c.font=`${1"], ["js/main.js", "c.fillStyle='#ced8cc';drawDisplay", "c.fillStyle='#e3d7bd';drawDisplay"], ["js/main.js", "c.fillStyle='#bac9ba';c.font='10p", "c.fillStyle='#d1c3a3';c.font='10p"], ["js/main.js", "c.fillStyle='#12271e';drawRoundRe", "c.fillStyle='#2a1d14';drawRoundRe"], ["js/main.js", "c.fillStyle='#79c89a';drawRoundRe", "c.fillStyle='#a8c070';drawRoundRe"]], "hooks": [["js/main.js", "paintUiFrame588(c,x,y,w,h,badge=true,glass=false){", "paintUiFrame588(c,x,y,w,h,badge=true,glass=false){if(globalThis.uiSkinR79PF4&&!globalThis.r79pf4Off&&globalThis.uiSkinR79PF4.frame(this,c,x,y,w,h,badge,glass))return;"], ["js/main.js", "uiButton504(c,b,color='#284554',ornate=false){", "uiButton504(c,b,color='#284554',ornate=false){if(globalThis.uiSkinR79PF4&&!globalThis.r79pf4Off&&globalThis.uiSkinR79PF4.button(this,c,b,color,ornate))return;"], ["js/main.js", "drawPressedButton(b){", "drawPressedButton(b){if(globalThis.uiSkinR79PF4&&!globalThis.r79pf4Off&&globalThis.uiSkinR79PF4.pressed(this,b))return;"], ["js/main.js", "this.drawSettingsGear514(c,b,G.land?G.resource.h*.82:38*G.k,G.k*.86);", "if(this.state!=='start')this.drawSettingsGear514(c,b,G.land?G.resource.h*.82:38*G.k,G.k*.86);"], ["js/main.js", "const maxTitleW=cw-32;", "const maxTitleW=cw-84;"], ["js/main.js", "px monospace`", "px sans-serif`"], ["js/main.js", "ctx.arc(kx,ky,joy.r*0.42,0,Math.PI*2);ctx.fillStyle='#284554';", "ctx.arc(kx,ky,joy.r*0.42,0,Math.PI*2);ctx.fillStyle='#6b5034';"], ["js/main.js", "b.slot===panel.selected?'#315b43':'#284554')", "b.slot===panel.selected?'#5a6e36':'#5a4430')"]]};
  G.prepareUiPaletteR79PF4 = function (modules) {
    const audit = { modules: 0, hooks: [], scoped: 0, scopedMissed: 0, global: 0, errors: [] };
    const map = new Map(DATA.global.map(([o, n]) => [o.toLowerCase(), n]));
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp("(['\"`])(" + DATA.global.map(x => x[0]).sort((a, b) => b.length - a.length).map(esc).join('|') + ")\\1", 'gi');
    for (const key of Object.keys(modules)) {
      try {
        const fn = modules[key]; if (typeof fn !== 'function') continue;
        let s = fn.toString(); const before = s;
        for (const [mod, nd, rp] of DATA.hooks) if (mod === key) { const n = s.split(nd).length - 1; audit.hooks.push([nd.slice(0, 36), n]); if (n) s = s.split(nd).join(rp); }
        for (const [mod, nd, rp] of DATA.scoped) if (mod === key) { if (s.split(nd).length === 2) { s = s.replace(nd, rp); audit.scoped++; } else audit.scopedMissed++; }
        s = s.replace(rx, (m, q, c) => { audit.global++; return q + (map.get(c.toLowerCase()) || c) + q; });
        if (s !== before) { modules[key] = Function('return (' + s + ')')(); audit.modules++; }
      } catch (e) { audit.errors.push(key + ': ' + String(e && e.message || e).slice(0, 160)); }
    }
    G.uiPaletteAuditR79PF4 = audit;
    return audit;
  };
  // ---------- runtime painters ----------
  const PAL = { outline: '#24180f', brassD: '#6b4f24', brassM: '#b8924a', brassL: '#dcc58d' };
  const patterns = new WeakMap(); let woodTile = null;
  function rand(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function makeWoodTile() { // 256x256 css units, rendered at 2x; tileable horizontal planks with painted grain
    const S = 2, W = 256, c = document.createElement('canvas'); c.width = W * S; c.height = W * S; const x = c.getContext('2d'); x.scale(S, S);
    x.fillStyle = '#3d2b1e'; x.fillRect(0, 0, W, W);
    const R = rand(9), plank = W / 6;
    for (let p = 0; p < 6; p++) { // per-plank tone
      const y0 = p * plank, t = R(); x.fillStyle = `rgba(${t < .5 ? '90,62,40' : '30,20,12'},${0.10 + 0.14 * R()})`; x.fillRect(0, y0, W, plank);
      for (let i = 0; i < 26; i++) { // grain streaks wrap horizontally
        const yy = y0 + 2 + R() * (plank - 4), amp = 0.6 + 1.6 * R(), lw = 0.5 + 1.3 * R(), dark = R() < .7;
        x.strokeStyle = dark ? `rgba(22,14,8,${0.10 + 0.16 * R()})` : `rgba(255,214,160,${0.04 + 0.05 * R()})`; x.lineWidth = lw;
        for (const off of [-W, 0]) { x.beginPath(); x.moveTo(off, yy); x.bezierCurveTo(off + W * .33, yy + amp, off + W * .66, yy - amp, off + W, yy); x.stroke(); }
      }
      if (R() < .55) { const kx = R() * W, ky = y0 + plank * (.3 + .4 * R()); x.strokeStyle = 'rgba(20,12,7,.28)'; x.lineWidth = 1; for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(kx, ky, 4 + k * 3, 1.6 + k * 1.2, 0, 0, 7); x.stroke(); } }
      x.fillStyle = 'rgba(14,9,5,.55)'; x.fillRect(0, y0, W, 1.1); x.fillStyle = 'rgba(255,220,170,.07)'; x.fillRect(0, y0 + 1.1, W, 1);
    }
    return c;
  }
  function woodPattern(c) {
    let p = patterns.get(c); if (p !== undefined) return p;
    try { woodTile = woodTile || makeWoodTile(); p = c.createPattern(woodTile, 'repeat'); if (p && p.setTransform && typeof DOMMatrix === 'function') p.setTransform(new DOMMatrix().scale(.5, .5)); }
    catch (e) { p = null; }
    patterns.set(c, p); return p;
  }
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const skin = {
    frame(self, c, x, y, w, h, badge, glass) {
      const size = Math.min(26, w / 5, h / 3), inset = size * 40 / 470, ix = x + inset, iy = y + inset, iw = w - inset * 2, ih = h - inset * 2;
      if (!(iw > 2 && ih > 2)) return false;
      c.save();
      const a0 = c.globalAlpha, pat = woodPattern(c);
      c.globalAlpha = a0 * (glass ? 0.80 : 0.95);
      c.fillStyle = pat || '#3d2b1e'; c.fillRect(ix, iy, iw, ih);
      c.globalAlpha = a0 * (glass ? 0.55 : 0.75);
      c.lineWidth = 1; c.strokeStyle = 'rgba(10,6,3,.55)'; c.strokeRect(ix + 1.5, iy + 1.5, iw - 3, ih - 3);
      c.strokeStyle = 'rgba(255,226,178,.16)'; c.strokeRect(ix + 2.5, iy + 2.5, iw - 5, ih - 5);
      c.globalAlpha = a0;
      self.drawGoldBorder520(c, x, y, w, h, size);
      if (badge) self.drawOriginalCrest523(c, x + w / 2, y + 2.2, Math.min(.45, w / 260));
      c.restore(); c.beginPath();
      return true;
    },
    button(self, c, b, color, ornate) {
      if (!b || !(b.w > 0 && b.h > 0)) return false;
      c.save();
      const size = Math.min(18, b.h * .4), inset = ornate ? size * 40 / 470 : 0, x = b.x + inset, y = b.y + inset, w = b.w - inset * 2, h = b.h - inset * 2;
      const body = () => { if (ornate) { c.beginPath(); c.rect(x, y, w, h); } else rr(c, b.x, b.y, b.w, b.h, 7); };
      c.fillStyle = color; body(); c.fill();
      const g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, 'rgba(255,238,200,.24)'); g.addColorStop(.46, 'rgba(255,238,200,.05)'); g.addColorStop(.54, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.26)');
      c.fillStyle = g; body(); c.fill();
      if (ornate) { self.drawGoldBorder520(c, b.x, b.y, b.w, b.h, size); self.drawDiamond524(c, b.x + b.w / 2, b.y + b.h - 1, 12); }
      else {
        rr(c, b.x - .5, b.y - .5, b.w + 1, b.h + 1, 7.5); c.lineWidth = 1.2; c.strokeStyle = 'rgba(26,16,9,.9)'; c.stroke();
        rr(c, b.x + .8, b.y + .8, b.w - 1.6, b.h - 1.6, 6.3); c.lineWidth = 1.3; c.strokeStyle = PAL.brassM; c.stroke();
      }
      c.restore(); c.beginPath();
      return true;
    },
    pressed(self, b) {
      const p = self.menuPressed;
      if (p && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { const c = self.ctx; c.save(); c.fillStyle = 'rgba(255,232,184,.22)'; rr(c, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 7); c.fill(); c.restore(); }
      return true;
    },
  };
  G.uiSkinR79PF4 = skin;
})(typeof globalThis !== 'undefined' ? globalThis : window);
