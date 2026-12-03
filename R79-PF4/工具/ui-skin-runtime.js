/* R79-PF4 UI skin: matte painted wood / antique brass / parchment to match the R79-PF4 buildings.
   1) prepareUiPaletteR79PF4(ENGINE_MODULES) runs before the engine is required: it swaps the cold UI colour literals
      (ink-green panels, neon green / teal buttons, cyan arcs, blue prep tint, black mono labels...) for the warm palette,
      in the module source text, so there is no per-frame cost. Hit areas and layouts are untouched.
   2) globalThis.uiSkinR79PF4 gives the shared panel frame a wood-board body and the panel buttons an enamel sheen
      and brass edge (hooks injected at the top of paintUiFrame588 / uiButton504 / drawPressedButton).
   globalThis.r79pf4Off=true falls back to the native drawing (A/B measurements). Nothing here throws: a missing
   anchor is recorded in the audit and simply leaves that piece of the old look. */
(function (G) {
  const DATA = /*__DATA__*/null;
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
