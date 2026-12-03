/* R79-PF4 · every weapon's projectile redrawn to match whoever fires it (user 2026-12-03: 所有武器弹道根据形象重新设计).
   Draw-only. Creation, flight paths, hit tests, damage, burn zones and timing are untouched.
   - towers: wooden arrow (crossbow tower), iron cannonball with smoke (cannon tower), spinning ice shard (frost tower),
     arcane orb with motes (mana tower), brass flak round with warm tracer and smoky air burst (anti-air)
   - robots / tanks: brass darts (drone bay), small brass rockets (mini robots), cyan beam with glow (laser, siege charge),
     brass tank shell with smoke; the tank shell's per-instance draw function is removed (it made saving fail mid-shot)
   - slingshot goblin: an acorn instead of the old forest-troll cut-out
   Impacts: the native square "death" particles of these shots are replaced by a matching burst (dust, splinters, frost,
   motes, sparks). All sprites are pre-rendered once; per frame it is drawImage + a capped particle pool.
   Muzzle alignment: each tower overlay registers its painted muzzle in audit.shots when a shot is created; this layer is
   installed last, reads those entries and fades the offset out over the flight exactly like the tower layers do.
   window.r79pf4Off=true falls back to the previous drawing (A/B). Never attaches anything to projectile objects. */
window.installProjArtR79PF4 = function ({ g, win }) {
  const audit = { shots: 0, draws: 0, impacts: 0, suppressed: 0, tankDrawRemoved: 0, errors: 0, lastError: null };
  const T = win?.originalNetwork627?.types;
  if (!T?.Projectile) { audit.lastError = 'types unavailable'; return { audit }; }
  const OFF = () => window.r79pf4Off === true;
  const touch = (typeof navigator !== 'undefined' && (navigator.maxTouchPoints > 0)) || ('ontouchstart' in window);
  const MAXP = touch ? 120 : 200, OUT = '#24180f', S = 4;
  const clock = () => (Number.isFinite(g.supportTime) ? g.supportTime : performance.now());
  // ---------- sprites (world units, pre-rendered at S px/unit, pointing +x) ----------
  const sprites = new Map();
  function sprite(key, w, h, draw) { let c = sprites.get(key); if (c) return c; c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const x = c.getContext('2d'); x.scale(S, S); x.translate(w / 2, h / 2); draw(x); c.wu = w; c.hu = h; sprites.set(key, c); return c; }
  function blit(c, s, x, y, ang, sc = 1, alpha = 1) { const a0 = c.globalAlpha; c.translate(x, y); if (ang) c.rotate(ang); if (alpha !== 1) c.globalAlpha = a0 * alpha; c.drawImage(s, -s.wu * sc / 2, -s.hu * sc / 2, s.wu * sc, s.hu * sc); if (alpha !== 1) c.globalAlpha = a0; if (ang) c.rotate(-ang); c.translate(-x, -y); }
  const glowDisc = (x, r, inner, outer) => { const g2 = x.createRadialGradient(0, 0, 0, 0, 0, r); g2.addColorStop(0, inner); g2.addColorStop(1, outer); x.fillStyle = g2; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  const SPR = {
    arrow: () => sprite('arrow', 28, 9, x => {
      x.lineCap = 'round'; x.strokeStyle = OUT; x.lineWidth = 2.8; x.beginPath(); x.moveTo(-12, 0); x.lineTo(8.5, 0); x.stroke();
      x.strokeStyle = '#8a6040'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-12, 0); x.lineTo(8.5, 0); x.stroke();
      x.strokeStyle = 'rgba(255,230,190,0.35)'; x.lineWidth = .5; x.beginPath(); x.moveTo(-11, -.4); x.lineTo(7.5, -.4); x.stroke();
      x.fillStyle = OUT; x.beginPath(); x.moveTo(14, 0); x.lineTo(7, -3); x.lineTo(8.2, 0); x.lineTo(7, 3); x.closePath(); x.fill();
      x.fillStyle = '#7d828a'; x.beginPath(); x.moveTo(12.8, 0); x.lineTo(7.7, -2.1); x.lineTo(8.6, 0); x.lineTo(7.7, 2.1); x.closePath(); x.fill();
      for (const [sy, col] of [[-1, '#a04a31'], [1, '#e8d9b4']]) { x.fillStyle = OUT; x.beginPath(); x.moveTo(-13.5, sy * .3); x.lineTo(-8.5, sy * .3); x.lineTo(-11.2, sy * 3.9); x.lineTo(-14.4, sy * 3.7); x.closePath(); x.fill(); x.fillStyle = col; x.beginPath(); x.moveTo(-13.1, sy * .6); x.lineTo(-9.3, sy * .6); x.lineTo(-11.4, sy * 3.1); x.lineTo(-13.8, sy * 3); x.closePath(); x.fill(); }
    }),
    dart: () => sprite('dart', 18, 7, x => { // drone bay: short brass dart
      x.lineCap = 'round'; x.strokeStyle = OUT; x.lineWidth = 2.6; x.beginPath(); x.moveTo(-7, 0); x.lineTo(5, 0); x.stroke();
      x.strokeStyle = '#b8924a'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-7, 0); x.lineTo(5, 0); x.stroke();
      x.fillStyle = OUT; x.beginPath(); x.moveTo(9, 0); x.lineTo(4, -2.4); x.lineTo(4, 2.4); x.closePath(); x.fill(); x.fillStyle = '#d9dde2'; x.beginPath(); x.moveTo(8, 0); x.lineTo(4.6, -1.5); x.lineTo(4.6, 1.5); x.closePath(); x.fill();
      x.fillStyle = OUT; x.fillRect(-8.5, -2.6, 3, 5.2); x.fillStyle = '#4f9aa8'; x.fillRect(-8, -2, 2, 4);
    }),
    cannonball: () => sprite('cannonball', 18, 18, x => {
      x.beginPath(); x.arc(0, 0, 6.6, 0, 7); x.fillStyle = OUT; x.fill();
      const g2 = x.createRadialGradient(-1.9, -2.1, .4, 0, 0, 6); g2.addColorStop(0, '#8b8f94'); g2.addColorStop(.45, '#4a4e54'); g2.addColorStop(1, '#25282c'); x.beginPath(); x.arc(0, 0, 5.6, 0, 7); x.fillStyle = g2; x.fill();
      x.fillStyle = 'rgba(255,240,210,0.45)'; x.beginPath(); x.ellipse(-2, -2.3, 1.5, .9, -.6, 0, 7); x.fill();
    }),
    tankshell: () => sprite('tankshell', 18, 10, x => {
      x.fillStyle = OUT; x.beginPath(); x.moveTo(8, 0); x.quadraticCurveTo(5.5, -3.6, 1.2, -3.4); x.lineTo(-7, -3.4); x.lineTo(-7, 3.4); x.lineTo(1.2, 3.4); x.quadraticCurveTo(5.5, 3.6, 8, 0); x.fill();
      x.fillStyle = '#b8924a'; x.fillRect(-6.2, -2.5, 7, 5); x.fillStyle = '#5b6066'; x.beginPath(); x.moveTo(6.9, 0); x.quadraticCurveTo(5, -2.6, 1.2, -2.5); x.lineTo(1.2, 2.5); x.quadraticCurveTo(5, 2.6, 6.9, 0); x.fill();
      x.fillStyle = 'rgba(255,240,210,0.4)'; x.fillRect(-6, -2, 6.6, .8);
    }),
    missile: () => sprite('missile', 18, 9, x => { // mini robot rocket: brass body, red tip, tiny fins
      x.fillStyle = OUT; x.beginPath(); x.moveTo(8.5, 0); x.lineTo(4.5, -2.8); x.lineTo(-5.5, -2.8); x.lineTo(-7.5, -4.2); x.lineTo(-8, 0); x.lineTo(-7.5, 4.2); x.lineTo(-5.5, 2.8); x.lineTo(4.5, 2.8); x.closePath(); x.fill();
      x.fillStyle = '#c9a35e'; x.fillRect(-5.5, -1.9, 10, 3.8); x.fillStyle = '#a04a31'; x.beginPath(); x.moveTo(7.4, 0); x.lineTo(4.4, -1.9); x.lineTo(4.4, 1.9); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,240,210,0.45)'; x.fillRect(-5, -1.5, 9, .7);
    }),
    flak: () => sprite('flak', 14, 7, x => {
      x.fillStyle = OUT; x.beginPath(); x.ellipse(0, 0, 6, 2.9, 0, 0, 7); x.fill();
      const g2 = x.createLinearGradient(0, -2.4, 0, 2.4); g2.addColorStop(0, '#e0c27a'); g2.addColorStop(1, '#7a5a26'); x.fillStyle = g2; x.beginPath(); x.ellipse(-.3, 0, 5, 2, 0, 0, 7); x.fill();
      x.fillStyle = '#c0442c'; x.fillRect(2.2, -1.8, 1.2, 3.6);
    }),
    ice: () => sprite('ice', 22, 13, x => {
      const pts = [[10, 0], [3.4, -4.4], [-6.6, -3.7], [-10, 0], [-6.6, 3.7], [3.4, 4.4]];
      x.fillStyle = OUT; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a * 1.1, b * 1.24) : x.moveTo(a * 1.1, b * 1.24)); x.closePath(); x.fill();
      x.fillStyle = '#7fb9cf'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill();
      x.fillStyle = '#cfeaf2'; x.beginPath(); x.moveTo(10, 0); x.lineTo(3.4, -4.4); x.lineTo(-6.6, -3.7); x.lineTo(-2.2, -.4); x.closePath(); x.fill();
      x.fillStyle = '#a6d3e2'; x.beginPath(); x.moveTo(10, 0); x.lineTo(-2.2, -.4); x.lineTo(-10, 0); x.lineTo(-6.6, 3.7); x.lineTo(3.4, 4.4); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = .6; x.beginPath(); x.moveTo(7.2, -.6); x.lineTo(1.2, -2.6); x.stroke();
    }),
    orb: () => sprite('orb', 22, 22, x => {
      glowDisc(x, 11, 'rgba(200,160,235,0.55)', 'rgba(120,70,170,0)');
      x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fillStyle = OUT; x.fill();
      const g2 = x.createRadialGradient(-1.3, -1.5, .3, 0, 0, 4.3); g2.addColorStop(0, '#f3e6ff'); g2.addColorStop(.35, '#b58ad6'); g2.addColorStop(1, '#4f3561'); x.beginPath(); x.arc(0, 0, 4.1, 0, 7); x.fillStyle = g2; x.fill();
    }),
    acorn: () => sprite('acorn', 14, 12, x => { // slingshot goblin ammo
      x.fillStyle = OUT; x.beginPath(); x.ellipse(1.2, 0, 5.2, 4.3, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(-3.1, 0, 3, 4.9, 0, 0, 7); x.fill();
      const g2 = x.createLinearGradient(0, -3.6, 0, 3.6); g2.addColorStop(0, '#c99a5c'); g2.addColorStop(1, '#8a5a30'); x.fillStyle = g2; x.beginPath(); x.ellipse(1.4, 0, 4.2, 3.4, 0, 0, 7); x.fill();
      x.fillStyle = '#5a3f2a'; x.beginPath(); x.ellipse(-3.1, 0, 2.2, 4.1, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(30,20,12,.55)'; x.lineWidth = .5; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(-4.6, i * 1.4); x.lineTo(-1.6, i * 1.4 + .6); x.stroke(); }
      x.fillStyle = 'rgba(255,236,200,.4)'; x.beginPath(); x.ellipse(2.2, -1.5, 1.6, .8, -.3, 0, 7); x.fill(); x.fillStyle = OUT; x.fillRect(-6.8, -.5, 1.8, 1);
    }),
    beam: () => sprite('beam', 64, 10, x => { // laser beam body (stretched along x at draw time)
      let g2 = x.createLinearGradient(0, -5, 0, 5); g2.addColorStop(0, 'rgba(80,200,215,0)'); g2.addColorStop(.3, 'rgba(90,210,222,.55)'); g2.addColorStop(.5, 'rgba(235,252,250,1)'); g2.addColorStop(.7, 'rgba(90,210,222,.55)'); g2.addColorStop(1, 'rgba(80,200,215,0)');
      x.fillStyle = g2; x.fillRect(-32, -5, 64, 10);
    }),
    flare: () => sprite('flare', 16, 16, x => glowDisc(x, 8, 'rgba(236,252,250,1)', 'rgba(90,210,222,0)')),
    puff: () => sprite('puff', 16, 16, x => glowDisc(x, 8, 'rgba(118,110,100,0.5)', 'rgba(96,90,82,0)')),
    dust: () => sprite('dust', 16, 16, x => glowDisc(x, 8, 'rgba(150,128,96,0.55)', 'rgba(140,120,90,0)')),
    frost: () => sprite('frost', 8, 8, x => { x.strokeStyle = 'rgba(232,248,255,0.95)'; x.lineWidth = .8; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); x.lineTo(-Math.cos(a) * 3, -Math.sin(a) * 3); x.stroke(); } }),
    spark: () => sprite('spark', 6, 6, x => glowDisc(x, 3, 'rgba(255,236,190,1)', 'rgba(255,170,80,0)')),
    mote: () => sprite('mote', 6, 6, x => glowDisc(x, 3, 'rgba(240,220,255,1)', 'rgba(160,110,210,0)')),
    splinter: () => sprite('splinter', 7, 3, x => { x.fillStyle = OUT; x.fillRect(-3.2, -1.1, 6.4, 2.2); x.fillStyle = '#9a7048'; x.fillRect(-2.8, -.6, 5.6, 1.2); }),
    shard: () => sprite('shard', 7, 4, x => { x.fillStyle = '#cfeaf2'; x.beginPath(); x.moveTo(3.4, 0); x.lineTo(-1, -1.8); x.lineTo(-3.4, 0); x.lineTo(-1, 1.8); x.closePath(); x.fill(); }),
    ring: () => sprite('ring', 40, 40, x => { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2.4; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.stroke(); }),
    flash: () => sprite('flash', 30, 30, x => glowDisc(x, 15, 'rgba(255,238,190,0.95)', 'rgba(255,150,60,0)')),
  };
  // ---------- particles (capped) ----------
  const parts = []; let lastStep = 0;
  function emit(kind, x, y, vx, vy, life, size, rot = 0, spin = 0, grav = 0) { if (parts.length >= MAXP) parts.shift(); parts.push({ kind, x, y, vx, vy, life, t: 0, size, rot, spin, grav }); }
  function step() { const now = performance.now(), dt = lastStep ? Math.min(.1, Math.max(0, (now - lastStep) / 1000)) : 0; lastStep = now; if (!dt) return;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; const d = Math.pow(.3, dt); p.vx *= d; if (!p.grav) p.vy *= d; p.rot += p.spin * dt; } }
  function drawParticles(c, inView) {
    for (const p of parts) { if (inView && !inView(p.x, p.y, 40)) continue; const k = p.t / p.life, s = SPR[p.kind]();
      const a = p.kind === 'ring' || p.kind === 'flash' ? (1 - k) * .85 : (1 - k * k);
      const sc = p.kind === 'puff' || p.kind === 'dust' ? p.size * (.55 + 1.0 * k) : p.kind === 'ring' ? p.size * (.3 + .9 * k) : p.kind === 'flash' ? p.size * (.6 + .6 * k) : p.size * (1 - .45 * k);
      blit(c, s, p.x, p.y, p.rot, sc, a); }
  }
  const R = Math.random;
  const IMPACT = {
    arrow(x, y) { for (let i = 0; i < 3; i++) emit('splinter', x, y, (R() - .5) * 70, -30 - R() * 40, .45, 1, R() * 6, (R() - .5) * 14, 160); emit('dust', x, y, 0, -6, .4, .55); },
    dart(x, y) { for (let i = 0; i < 3; i++) emit('spark', x, y, (R() - .5) * 110, (R() - .6) * 90, .25, .8); },
    cannon(x, y) { emit('flash', x, y - 4, 0, 0, .16, 1.1); for (let i = 0; i < 6; i++) emit('dust', x + (R() - .5) * 10, y + (R() - .5) * 6, (R() - .5) * 70, -10 - R() * 30, .75, .9 + R() * .5); for (let i = 0; i < 6; i++) emit('spark', x, y, (R() - .5) * 150, -40 - R() * 110, .32, .9, 0, 0, 260); },
    shell(x, y) { emit('flash', x, y, 0, 0, .14, .8); for (let i = 0; i < 4; i++) emit('dust', x, y, (R() - .5) * 60, -8 - R() * 20, .6, .7); for (let i = 0; i < 4; i++) emit('spark', x, y, (R() - .5) * 130, -30 - R() * 90, .26, .8, 0, 0, 240); },
    missile(x, y) { emit('flash', x, y, 0, 0, .13, .7); for (let i = 0; i < 3; i++) emit('puff', x, y, (R() - .5) * 50, -10 - R() * 20, .5, .55); for (let i = 0; i < 3; i++) emit('spark', x, y, (R() - .5) * 120, (R() - .7) * 100, .24, .7); },
    flak(x, y) { emit('flash', x, y, 0, 0, .17, 1.0); for (let i = 0; i < 5; i++) emit('puff', x + (R() - .5) * 8, y + (R() - .5) * 8, (R() - .5) * 46, (R() - .5) * 40 - 6, .7, .75 + R() * .35); for (let i = 0; i < 7; i++) { const a = R() * 6.28; emit('spark', x, y, Math.cos(a) * 150, Math.sin(a) * 120, .26, .75); } },
    ice(x, y) { emit('ring', x, y, 0, 0, .34, .75); for (let i = 0; i < 6; i++) { const a = R() * 6.28; emit('shard', x, y, Math.cos(a) * 85, Math.sin(a) * 70 - 25, .4, 1.1, a, (R() - .5) * 10, 180); } for (let i = 0; i < 4; i++) emit('frost', x, y, (R() - .5) * 50, (R() - .5) * 50, .55, .8, R() * 3, 2); },
    orb(x, y) { emit('ring', x, y, 0, 0, .38, .85); for (let i = 0; i < 8; i++) { const a = i * .785; emit('mote', x, y, Math.cos(a) * 70, Math.sin(a) * 60, .42, 1.1); } },
    beam(x, y) { emit('flare', x, y, 0, 0, .16, 1); for (let i = 0; i < 4; i++) emit('spark', x, y, (R() - .5) * 120, (R() - .5) * 120, .22, .7); },
    acorn(x, y) { emit('dust', x, y, 0, -8, .4, .5); for (let i = 0; i < 2; i++) emit('splinter', x, y, (R() - .5) * 60, -30 - R() * 30, .4, .8, R() * 6, (R() - .5) * 12, 160); },
    rock(x, y) { for (let i = 0; i < 5; i++) emit('dust', x + (R() - .5) * 14, y, (R() - .5) * 60, -8 - R() * 20, .7, .9 + R() * .4); },
  };
  function impact(style, x, y) { const f = IMPACT[style]; if (!f || !Number.isFinite(x) || !Number.isFinite(y)) return; f(x, y); audit.impacts++; }
  // ---------- shooter registration (outermost link of the native __towerShotVisual chain) ----------
  const meta = new WeakMap();
  const OV = ['arrowAaL1', 'arrowHigher', 'aaHigher', 'cannonL1', 'cannonHigher', 'magicNetL1'];
  const prevShot = win.__towerShotVisual;
  win.__towerShotVisual = function (p, b, ...rest) {
    const eng = window.previewEngine || {}, lens = OV.map(k => eng[k]?.audit?.shots?.length || 0);
    const r = prevShot?.call(this, p, b, ...rest);
    try {
      let ox = 0, oy = 0;
      OV.forEach((k, i) => { const sh = eng[k]?.audit?.shots; if (!sh || sh.length <= lens[i]) return; const e = sh[sh.length - 1], st = e.emitter || e.muzzle; if (!st) return;
        if (k === 'magicNetL1' && !(b && b.level > 1)) return;
        const oyAdj = (k === 'aaHigher' || (k === 'arrowAaL1' && e.key === 'anti')) ? 15 : 0; ox += st[0] - p.x; oy += st[1] - (p.y - oyAdj); });
      const tx = p.target?.x ?? p.x, ty = p.target?.y ?? p.y;
      meta.set(p, { robot: !!b?.isRobot, ox, oy, d0: Math.max(1, Math.hypot(tx - p.x, ty - p.y)) });
      audit.shots++;
    } catch (e) { audit.errors++; audit.lastError = String(e); }
    return r;
  };
  // ---------- projectile drawing ----------
  const STYLE = { arrow: 'arrow', cannon: 'cannon', ice: 'ice', mana: 'orb', miniMissile: 'missile' };
  const last = new WeakMap();   // p -> {x,y,a,stamp}
  function styleOf(p) { if (p.batAntiAirBN || p.stoneRock) return null; const s = STYLE[p.kind]; if (!s) return null; if (s === 'arrow' && meta.get(p)?.robot) return 'dart'; return s; }
  function track(p, x, y, fallbackAng) { let L = last.get(p); const t = clock(); let ang = fallbackAng;
    if (L) { const dx = x - L.x, dy = y - L.y; if (dx * dx + dy * dy > .25) ang = Math.atan2(dy, dx); else ang = L.a; }
    const newStep = !L || L.stamp !== t; if (!L) { L = { x, y, a: ang, stamp: t }; last.set(p, L); } else { L.x = x; L.y = y; L.a = ang; L.stamp = t; }
    return { ang, newStep }; }
  const pd = T.Projectile.prototype.draw;
  T.Projectile.prototype.draw = function (c, ...a) {
    if (OFF()) return pd.call(this, c, ...a);
    const style = styleOf(this); if (!style) return pd.call(this, c, ...a);
    try {
      let m = meta.get(this);
      if (!m) { const tx = this.target?.x ?? this.x, ty = this.target?.y ?? this.y; m = { robot: false, ox: 0, oy: 0, d0: Math.max(1, Math.hypot(tx - (this.launchX ?? this.x), ty - (this.launchY ?? this.y))) }; meta.set(this, m); }
      const lx = this.launchX ?? this.x, ly = this.launchY ?? this.y, prog = Math.max(0, Math.min(1, Math.hypot(this.x - lx, this.y - ly) / m.d0)), f = 1 - prog;
      const x = this.x + m.ox * f, y = (style === 'cannon' && Number.isFinite(this.renderY) ? this.renderY : this.y) + m.oy * f;
      const tx = this.target?.x ?? x, ty = this.target?.y ?? y, { ang, newStep } = track(this, x, y, Math.atan2(ty - y, tx - x));
      c.save();
      if (style === 'arrow' || style === 'dart') { // faint motion streak behind the head
        c.strokeStyle = 'rgba(255,244,220,.22)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(ang) * 10, y - Math.sin(ang) * 10); c.lineTo(x - Math.cos(ang) * 26, y - Math.sin(ang) * 26); c.stroke();
        blit(c, SPR[style](), x, y, ang, style === 'arrow' ? .95 : 1);
      } else if (style === 'cannon') { blit(c, SPR.cannonball(), x, y, 0, 1); if (newStep && R() < .7) emit('puff', x - Math.cos(ang) * 6, y - Math.sin(ang) * 6, (R() - .5) * 8, -6, .55, .55); }
      else if (style === 'ice') { blit(c, SPR.ice(), x, y, ang, .95); if (newStep && R() < .6) emit('frost', x + (R() - .5) * 5, y + (R() - .5) * 5, 0, 8, .45, .7, R() * 3, 2); }
      else if (style === 'orb') { const t = clock() / 1000; blit(c, SPR.orb(), x, y, 0, 1); for (let i = 0; i < 3; i++) { const q = t * 7 + i * 2.09; blit(c, SPR.mote(), x + Math.cos(q) * 7, y + Math.sin(q) * 3.8, 0, .7); } if (newStep && R() < .5) emit('mote', x + (R() - .5) * 5, y + (R() - .5) * 5, 0, -8, .5, .8); }
      else if (style === 'missile') { blit(c, SPR.missile(), x, y, ang, 1); if (newStep && R() < .7) emit('puff', x - Math.cos(ang) * 8, y - Math.sin(ang) * 8, 0, -4, .4, .38); }
      c.restore(); audit.draws++;
    } catch (e) { audit.errors++; audit.lastError = String(e); return pd.call(this, c, ...a); }
  };
  // ---------- anti-air (replaces the R79-PF2 tracer drawing; layers already hand over the muzzle-aligned air position) ----------
  const aaTrail = new WeakMap();
  const aa = win.aaShellR79PF2 || window.aaShellR79PF2, oldAaDraw = aa?.draw;
  if (aa && oldAaDraw) aa.draw = function (c, p, x, y, angle, level) {
    if (OFF()) return oldAaDraw.call(this, c, p, x, y, angle, level);
    try {
      let tr = aaTrail.get(p); const t = clock(); if (!tr) { tr = { pts: [], stamp: null }; aaTrail.set(p, tr); }
      const len = level >= 4 ? 8 : level >= 2 ? 7 : 6;
      if (tr.stamp !== t) { tr.stamp = t; tr.pts.unshift(x, y); if (tr.pts.length > len * 2) tr.pts.length = len * 2; } else { tr.pts[0] = x; tr.pts[1] = y; }
      tr.x = x; tr.y = y;
      const n = tr.pts.length / 2; c.save(); c.lineCap = 'round';
      for (let i = n - 1; i > 0; i--) { const k = 1 - i / n; c.strokeStyle = `rgba(244,200,124,${(.7 * k).toFixed(3)})`; c.lineWidth = 3.4 * k + .8; c.beginPath(); c.moveTo(tr.pts[2 * i], tr.pts[2 * i + 1]); c.lineTo(tr.pts[2 * i - 2], tr.pts[2 * i - 1]); c.stroke(); }
      blit(c, SPR.spark(), x, y, 0, 2.6, .9); blit(c, SPR.flak(), x, y, angle, level >= 4 ? 1.6 : level >= 2 ? 1.45 : 1.3);
      c.restore(); audit.draws++;
      return true;
    } catch (e) { audit.errors++; audit.lastError = String(e); return oldAaDraw.call(this, c, p, x, y, angle, level); }
  };
  // ---------- slingshot goblin ammo ----------
  const rArt = win.rangedTrollArtBN, oldSeed = rArt?.drawSeed;
  if (rArt && oldSeed) { try { rArt.drawSeed = function (c, x, y, angle) { if (OFF()) return oldSeed.call(this, c, x, y, angle); try { c.save(); blit(c, SPR.acorn(), x, y, (angle || 0) + clock() / 90, 1.05); c.restore(); audit.draws++; return true; } catch (e) { audit.errors++; return oldSeed.call(this, c, x, y, angle); } }; } catch (e) { audit.lastError = 'seed hook: ' + e; } }
  // ---------- tank shells: remove the per-instance draw closure (it broke saving) and draw from the prototype ----------
  const tankMeta = new WeakMap();
  if (T.Tank?.prototype?.launchShell && T.TankShell) {
    const ls = T.Tank.prototype.launchShell;
    T.Tank.prototype.launchShell = function (...args) {
      const first = g.projectiles.length, r = ls.apply(this, args);
      for (let i = first; i < g.projectiles.length; i++) { const p = g.projectiles[i]; if (p?.kind !== 'tankShell') continue;
        const L = window.previewEngine?.tankLayersR29?.audit?.launches, e = L && L[L.length - 1], off = e?.visualOffset || [0, 0];
        if (Object.prototype.hasOwnProperty.call(p, 'draw')) { delete p.draw; audit.tankDrawRemoved++; }
        tankMeta.set(p, { ox: off[0] || 0, oy: off[1] || 0, d0: Math.max(1, Math.hypot(p.tx - p.x, p.ty - p.y)) }); }
      return r;
    };
    const td = T.TankShell.prototype.draw;
    T.TankShell.prototype.draw = function (c, ...a) {
      const m = tankMeta.get(this);
      if (OFF() || !m) return td.call(this, c, ...a);
      try { const k = Math.min(1, Math.hypot(this.tx - this.x, this.ty - this.y) / m.d0), x = this.x + m.ox * k, y = this.y + m.oy * k;
        const { ang, newStep } = track(this, x, y, Math.atan2(this.ty - y, this.tx - x));
        c.save(); blit(c, SPR.tankshell(), x, y, ang, 1); c.restore(); if (newStep && R() < .6) emit('puff', x - Math.cos(ang) * 8, y - Math.sin(ang) * 8, 0, -5, .45, .42); audit.draws++;
      } catch (e) { audit.errors++; return td.call(this, c, ...a); }
    };
  }
  // ---------- robot laser and siege beam ----------
  function beam(c, x0, y0, x1, y1, width, alpha) { const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return; const s = SPR.beam(); c.save(); c.globalAlpha *= alpha; c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.drawImage(s, 0, -width / 2, L, width); c.restore(); }
  if (T.RobotLaser) {
    const rl = T.RobotLaser.prototype.draw, hit = new WeakSet();
    T.RobotLaser.prototype.draw = function (c, ...a) {
      if (OFF() || this.ghostBeamBN || this instanceof (T.RobotSiegeLaser || function () {})) return rl.call(this, c, ...a);
      try { const al = Math.max(0, Math.min(1, this.life / 7)); beam(c, this.x, this.y, this.tx, this.ty, 9, al); c.save(); blit(c, SPR.flare(), this.x, this.y, 0, .8, al); blit(c, SPR.flare(), this.tx, this.ty, 0, 1.1, al); c.restore();
        if (!hit.has(this)) { hit.add(this); impact('beam', this.tx, this.ty); } audit.draws++;
      } catch (e) { audit.errors++; return rl.call(this, c, ...a); }
    };
  }
  if (T.RobotSiegeLaser) {
    const sd = T.RobotSiegeLaser.prototype.draw;
    T.RobotSiegeLaser.prototype.draw = function (c, ...a) {
      if (OFF()) return sd.call(this, c, ...a);
      try { c.save();
        if (!this.fired) { const k = Math.max(0, Math.min(1, (24 - this.charge) / 24)); blit(c, SPR.flare(), this.x, this.y, 0, .8 + 1.6 * k, .55 + .45 * k); blit(c, SPR.spark(), this.x, this.y, 0, 1 + 2 * k, 1); }
        else { const al = Math.max(0, Math.min(1, this.life / 18)); beam(c, this.x, this.y, this.tx, this.ty, 24, al * .8); beam(c, this.x, this.y, this.tx, this.ty, 11, al); blit(c, SPR.flare(), this.tx, this.ty, 0, 2.2, al); }
        c.restore(); audit.draws++;
      } catch (e) { audit.errors++; return sd.call(this, c, ...a); }
    };
  }
  // ---------- impacts: swap the native square death particles of these shots for the matching burst ----------
  const HIT = new Set(['#FFEB3B', '#FF8F00', '#B3E5FC', '#EA80FC', '#80DEEA', '#9BE8FF']);
  let cur = null, died = null, diedStyle = null, diedAt = null, diedDone = false;
  function deathStyle(p) {
    if (p.batAntiAirBN) return 'flak'; if (p.stoneRock) return 'rock'; if (p.kind === 'rangedTrollSeed') return 'acorn';
    if (p.kind === 'tankShell') return tankMeta.has(p) ? 'shell' : null; if (p.kind === 'robotLaser') return p.ghostBeamBN ? null : 'beam';
    return styleOf(p);
  }
  function wrapUpdate(C) { if (!C?.prototype?.update) return; const u = C.prototype.update; C.prototype.update = function (...a) { const was = this.dead; cur = this; try { return u.apply(this, a); } finally { cur = null; if (!was && this.dead) { died = this; diedStyle = deathStyle(this); diedDone = false; const L = this.batAntiAirBN ? aaTrail.get(this) : null; diedAt = L && Number.isFinite(L.x) ? [L.x, L.y] : null; } } }; }
  wrapUpdate(T.Projectile); wrapUpdate(T.TankShell); wrapUpdate(T.RobotLaser); if (T.RobotSiegeLaser && T.RobotSiegeLaser.prototype.update !== T.RobotLaser?.prototype.update) wrapUpdate(T.RobotSiegeLaser);
  const sp = g.spawnParticles;
  g.spawnParticles = function (x, y, color, count, ...rest) {
    if (!OFF()) {
      if (died && diedStyle && x === died.x && y === died.y && HIT.has(color)) { if (!diedDone) { diedDone = true; if (diedAt) impact(diedStyle, diedAt[0], diedAt[1]); else impact(diedStyle, x, y); } audit.suppressed++; return; }
      if (cur && HIT.has(color) && deathStyle(cur) && Math.abs(x - cur.x) < 60 && Math.abs(y - cur.y) < 80) { audit.suppressed++; return; }
    }
    return sp.call(this, x, y, color, count, ...rest);
  };
  // ---------- particle layer (world space, after native particles) ----------
  const re = g.drawRepairEffects;
  g.drawRepairEffects = function (ctx, inView, ...rest) { const r = re.call(this, ctx, inView, ...rest); if (!OFF()) { try { step(); if (parts.length) { ctx.save(); drawParticles(ctx, inView); ctx.restore(); } } catch (e) { audit.errors++; audit.lastError = String(e); } } return r; };
  const api = { audit, parts, sprites, impact };
  window.projArtR79PF4 = api; if (win) win.projArtR79PF4 = api;
  return api;
};
