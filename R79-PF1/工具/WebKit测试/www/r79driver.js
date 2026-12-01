// Drives the R79 web build inside an iframe: home -> N computer allies -> start -> in-match sampling.
const send = (s) => window.webkit?.messageHandlers?.log?.postMessage(String(s));
const Q = new URLSearchParams(location.search);
const ALLIES = +(Q.get('allies') ?? 8), SECS = +(Q.get('secs') || 60), APP = Q.get('app') || 'w/';
const f = document.getElementById('f'), T0 = performance.now(), marks = {};
const mark = (k) => { marks[k] = Math.round(performance.now() - T0); send('MARK ' + k + ' ' + marks[k]); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, label, timeout) { const end = performance.now() + timeout; while (performance.now() < end) { try { const v = fn(); if (v) return v; } catch (_) {} await sleep(50); } throw Error('timeout ' + label); }
f.src = APP + 'index.html' + (Q.get('qs') ? '?' + Q.get('qs') : '');
const TWICE = Q.get('twice') === '1';
(async () => {
  const out = { marks, allies: ALLIES, secs: SECS };
  try {
    const W = () => f.contentWindow;
    let lastPct = -1;
    const watch = setInterval(() => { try { const bar = W().document.getElementById('load-bar'), ph = W().document.getElementById('load-phase'); const pct = bar && !bar.hidden ? Math.round(+bar.value) : null; if (pct !== null && pct !== lastPct) { lastPct = pct; send('PROG ' + Math.round(performance.now() - T0) + ' ' + pct + ' ' + (ph ? ph.textContent : '')); } } catch (_) {} }, 100);
    await until(() => W().previewEngine?.game?.state === 'start', 'home-state', 300000);
    await until(() => { const l = W().document.getElementById('loading'); return !l || l.hidden || W().getComputedStyle(l).display === 'none'; }, 'home-overlay', 120000);
    mark('home');
    const g = W().previewEngine.game;
    await sleep(1500);
    for (let i = 0; i < ALLIES; i++) if (!g.allySlots[i]) g.toggleAllySlot(i, true);
    const b = g.getStartActionButtons().find((x) => x.id === 'startGame');
    const c = W().document.getElementById('game');
    const x = b.x + b.w / 2, y = b.y + b.h / 2, PE = W().PointerEvent;
    mark('click');
    c.dispatchEvent(new PE('pointerdown', { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' }));
    c.dispatchEvent(new PE('pointerup', { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' }));
    await until(() => (g.state === 'prep' || g.state === 'hunt') && !g.roundStarting && !g.roundLoading591, 'match', 900000);
    mark('match');
    try { const ck = await W().caches.open('demon-elves-web-packs-v1'); const ks = await ck.keys(); out.cacheKeysAtMatch = ks.length; out.cacheKeySample = ks.slice(0, 2).map(k => k.url); await sleep(3000); out.cacheKeysLater = (await ck.keys()).length; } catch (e) { out.cacheErr = String(e); }
    out.timeline = (() => { const t0 = W().performance.timeOrigin; const off = (t0 - performance.timeOrigin); return W().performance.getEntriesByType('resource').map(r => [r.name.replace(W().location.origin + '/w/', ''), Math.round(r.startTime + off), Math.round(r.responseEnd + off), r.decodedBodySize || 0, r.initiatorType]); })();
    try { out.loadAudit = { history: (W().webLoadProgress?.history || []).slice(-400), native: W().nativeLoadAuditR72?.snapshot?.() }; } catch (e) { out.loadAudit = String(e); }
    clearInterval(watch);
    out.allySlots = g.allySlots.filter(Boolean).length; out.difficulty = g.trollDifficulty;
    if (Q.get('reenter') === '1') {
      // exit through the session menu like a player, then start a new match in the same page
      const nRes0 = W().performance.getEntriesByType('resource').length;
      W().confirm = () => true;
      g.sessionMenuOpen = true; await sleep(300);
      const ex = g.sessionMenuButtons().find((x) => x.id === 'exit');
      out.reenter = { exitButton: !!ex };
      if (ex) g.handleTap(ex.x + ex.w / 2, ex.y + ex.h / 2);
      try { await until(() => g.state === 'start', 'back-home', 20000); out.reenter.home = true; } catch (e) { out.reenter.home = false; out.reenter.state = g.state; }
      if (out.reenter.home) {
        await sleep(1500);
        for (let i = 0; i < ALLIES; i++) if (!g.allySlots[i]) g.toggleAllySlot(i, true);
        const b3 = g.getStartActionButtons().find((x) => x.id === 'startGame'), c3 = W().document.getElementById('game'), PE3 = W().PointerEvent, t3 = performance.now();
        c3.dispatchEvent(new PE3('pointerdown', { pointerId: 11, clientX: b3.x + b3.w / 2, clientY: b3.y + b3.h / 2, bubbles: true, isPrimary: true, pointerType: 'touch' }));
        c3.dispatchEvent(new PE3('pointerup', { pointerId: 11, clientX: b3.x + b3.w / 2, clientY: b3.y + b3.h / 2, bubbles: true, isPrimary: true, pointerType: 'touch' }));
        try { await until(() => (g.state === 'prep' || g.state === 'hunt') && !g.roundStarting && !g.roundLoading591, 'match-again', 600000); out.reenter.matchAgainMs = Math.round(performance.now() - t3); } catch (e) { out.reenter.matchAgain = String(e); }
        out.reenter.newRequests = W().performance.getEntriesByType('resource').slice(nRes0).map((r) => r.name.replace(W().location.origin, '')).slice(0, 40);
        out.reenter.newRequestCount = W().performance.getEntriesByType('resource').length - nRes0;
        out.reenter.loadFailed = !!W().document.getElementById('loading')?.classList.contains('failed');
      }
      send('REENTER ' + JSON.stringify({ home: out.reenter.home, ms: out.reenter.matchAgainMs, newRequests: out.reenter.newRequestCount, failed: out.reenter.loadFailed }));
    }
  if (!TWICE) {
    const IMMORTAL = Q.get('immortal') === '1', FF = +(Q.get('ff') || 0), CAM = Q.get('cam');
    const keepAlive = () => { if (IMMORTAL && g.player && !g.player.dead) { g.player.hp = g.player.maxHp; g.player.invincibleTime = 1e9; } };
    if (IMMORTAL && g.player) { try { Object.defineProperty(g.player, 'dead', { configurable: true, get: () => false, set: () => {} }); } catch (_) {} }
    if (FF) {
      const t1 = performance.now(), steps = Math.round(FF * 60);
      for (let i = 0; i < steps; i++) {
        keepAlive();
        if (!g.robotGuideBN?.combatPaused?.()) { g.update(1000 / 60); if (g.state !== 'start') g.updateCamera(); }
        if (i % 60 === 59) await sleep(0);
        if (g.state !== 'prep' && g.state !== 'hunt') break;
      }
      out.ff = { realMs: Math.round(performance.now() - t1), hunt: Math.round(g.huntElapsed || 0), wave: g.waveNumber, state: g.state, loseReason: g.loseReason || null };
      send('FF ' + JSON.stringify(out.ff)); await sleep(2000);
    }
    let camTarget = null, camI = 0;
    const busyCam = () => {
      const z = g.zoom(), vw = W().innerWidth / z, vh = W().innerHeight / z;
      if (camI++ % 120 === 0) {
        const pts = [];
        for (const h of g.hounds || []) if (!h.dead) pts.push(h);
        for (const bb of g.buildings || []) if (!bb.dead) pts.push(bb);
        for (const p of g.peasants || []) pts.push(p);
        for (const a2 of g.allies || []) if (!a2.dead) pts.push(a2);
        if (g.troll && !g.troll.dead) pts.push(g.troll);
        let best = null, bestN = -1;
        for (let k = 0; k < pts.length; k += Math.max(1, Math.floor(pts.length / 80))) { const c0 = pts[k]; let n0 = 0; for (const p of pts) if (Math.abs(p.x - c0.x) < vw / 2 && Math.abs(p.y - c0.y) < vh / 2) n0++; if (n0 > bestN) { bestN = n0; best = c0; } }
        if (best) camTarget = { x: best.x - vw / 2, y: best.y - vh * 0.5 };
      }
      if (!camTarget || !g.cameraFollow) return;
      g.manualCamera394 = true;
      const fo = g.cameraFollow, dx = camTarget.x - fo.x, dy = camTarget.y - fo.y, d = Math.hypot(dx, dy), step = Math.min(d, Math.max(4, d * 0.08), 25);
      if (d > 0.5) { fo.x += dx / d * step; fo.y += dy / d * step; }
    };
    // in-match: rAF pacing + game update/draw JS time
    const T = { u: 0, d: 0 }; const u0 = g.update, d0 = g.draw;
    g.update = function (...a) { const t = W().performance.now(); try { return u0.apply(this, a); } finally { T.u += W().performance.now() - t; } };
    g.draw = function (...a) { const t = W().performance.now(); try { return d0.apply(this, a); } finally { T.d += W().performance.now() - t; } };
    const rows = []; let last = null, n = 0, o17 = 0, o33 = 0, max = 0, secStart = performance.now(), sec = 0;
    send('MEASURE_START');
    await new Promise((resolve) => {
      function tick(ts) {
        keepAlive(); if (CAM === 'busy') busyCam();
        if (last !== null) { const dt = ts - last; n++; if (dt > 17.5) o17++; if (dt > 34) o33++; if (dt > max) max = dt; }
        last = ts;
        if (performance.now() - secStart >= 1000) { sec++; rows.push({ s: sec, frames: n, o17, o33, max: +max.toFixed(1), upd: +(T.u / Math.max(1, n)).toFixed(2), draw: +(T.d / Math.max(1, n)).toFixed(2), state: g.state, wave: g.waveNumber, hounds: (g.hounds || []).filter(h => !h.dead).length }); send('SEC ' + JSON.stringify(rows[rows.length - 1])); n = o17 = o33 = 0; max = 0; T.u = T.d = 0; secStart = performance.now(); }
        if (sec >= SECS) return resolve();
        W().requestAnimationFrame(tick);
      }
      W().requestAnimationFrame(tick);
    });
    send('MEASURE_END');
    out.rows = rows;
    const wl = W().webLoadProgress; out.packAudit = W().imagePackAuditR78 && { completed: W().imagePackAuditR78.completed, maxActive: W().imagePackAuditR78.maxActive, bytes: W().imagePackAuditR78.bytes, peakRetainedBytes: W().imagePackAuditR78.peakRetainedBytes, cacheHits: W().imagePackAuditR78.cacheHits || 0, prefetched: W().imagePackAuditR78.prefetched || 0, failed: W().imagePackAuditR78.failed };
    out.decodeAudit = W().webImageAudit && { started: W().webImageAudit.started, completed: W().webImageAudit.completed, maxActive: W().webImageAudit.maxActive };
    out.canvas = (() => { const cv = W().document.getElementById('game'); return cv && [cv.width, cv.height]; })();
    out.res = (() => { const r = W().performance.getEntriesByType('resource'); return { n: r.length, mb: +(r.reduce((s, x) => s + (x.decodedBodySize || 0), 0) / 1048576).toFixed(1) }; })();
  }
    if (TWICE) {
      const loadOnce = async (tag) => {
        const s0 = performance.now(); f.src = APP + 'index.html?r=' + tag;
        await sleep(300);
        await until(() => W().previewEngine?.game?.state === 'start', 'home2', 300000);
        await until(() => { const l = W().document.getElementById('loading'); return !l || l.hidden || W().getComputedStyle(l).display === 'none'; }, 'overlay2', 120000);
        const home = Math.round(performance.now() - s0); const g2 = W().previewEngine.game; await sleep(1500);
        for (let i = 0; i < ALLIES; i++) if (!g2.allySlots[i]) g2.toggleAllySlot(i, true);
        const b2 = g2.getStartActionButtons().find((x) => x.id === 'startGame'), c2 = W().document.getElementById('game'), PE2 = W().PointerEvent;
        const c0 = performance.now();
        c2.dispatchEvent(new PE2('pointerdown', { pointerId: 9, clientX: b2.x + b2.w / 2, clientY: b2.y + b2.h / 2, bubbles: true, isPrimary: true, pointerType: 'touch' }));
        c2.dispatchEvent(new PE2('pointerup', { pointerId: 9, clientX: b2.x + b2.w / 2, clientY: b2.y + b2.h / 2, bubbles: true, isPrimary: true, pointerType: 'touch' }));
        await until(() => (g2.state === 'prep' || g2.state === 'hunt') && !g2.roundStarting && !g2.roundLoading591, 'match2', 900000);
        const r = { home, clickToMatch: Math.round(performance.now() - c0), packAudit: W().imagePackAuditR78 && { cacheHits: W().imagePackAuditR78.cacheHits || 0, completed: W().imagePackAuditR78.completed, prefetched: W().imagePackAuditR78.prefetched || 0 }, requests: W().performance.getEntriesByType('resource').length };
        try { const ck = await W().caches.open('demon-elves-web-packs-v1'); r.cacheKeys = (await ck.keys()).length; const spec = W().webLoadProgress && null; const m0 = await (await W().fetch('startup-manifest.json')).json().catch(() => null); } catch (e) { r.cacheErr = String(e); }
        r.ev = (W().imagePackAuditR78?.events || []).slice(0, 3); r.packNet = W().performance.getEntriesByType('resource').filter(x => /startup-packs/.test(x.name)).length;
        send('LOAD2 ' + JSON.stringify(r)); return r;
      };
      out.second = await loadOnce('warm');
    }
  } catch (e) { out.error = String(e && e.message) + ' | ' + String(e && e.stack || e); try { const w0 = f.contentWindow; out.failDetail = { detail: w0.document.getElementById('load-detail')?.textContent, phase: w0.document.getElementById('load-phase')?.textContent, failed: w0.document.getElementById('loading')?.classList.contains('failed'), hist: (w0.webLoadProgress?.history || []).slice(-6) }; } catch (_) {} send('FAILED ' + out.error + ' ' + JSON.stringify(out.failDetail || {}).slice(0, 1500)); }
  send('RESULT ' + JSON.stringify(out));
  send('__DONE__');
})();
