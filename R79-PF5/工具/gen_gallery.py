#!/usr/bin/env python3
"""白底建筑美术馆：从 gallery/gallery.json 生成
   gallery/index.html       —— 发布用页面（不带 doctype/html/body，发布时外面会包一层）
   gallery/standalone.html  —— 本机直接双击打开的版本（带 doctype 和 charset）
图片在 gallery/img/new/<id>.webp（新质感）和 gallery/img/orig/<id>.webp（改质感前）。"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
G = os.path.join(HERE, 'gallery')
data = json.load(open(os.path.join(G, 'gallery.json'), encoding='utf-8'))
n = sum(len(g['items']) for s in data for g in s['groups'])

BODY = r'''<title>恶魔与精灵建筑美术馆</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600;700&family=Noto+Sans+SC:wght@400;500&display=swap">
<style>
/* 布局：白色展墙。每种建筑一块铭牌（名称、等级范围），下面一排各级建筑；顶部一条吸顶的切换栏。只做白底一种配色（用户点名要白底）。 */
:root {
  color-scheme: light;
  --wall: #ffffff;        /* 展墙白 */
  --ink: #1f1b16;         /* 铭牌文字：暖黑 */
  --muted: #776d61;       /* 说明文字 */
  --hair: #ebe6de;        /* 细分隔线 */
  --chip: #f4f1ec;        /* 切换按钮底 */
  --brass: #8c6526;       /* 唯一强调色：古铜，取自游戏里的金框 */
  --serif: "Noto Serif SC", "Songti SC", "STSong", serif;
  --sans: "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}
html { background: var(--wall); -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--wall); color: var(--ink); font-family: var(--sans); font-size: 15px; line-height: 1.6; }
.wrap { max-width: 1120px; margin: 0 auto; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); box-sizing: border-box; }
header.intro { padding-top: 40px; padding-bottom: 20px; display: grid; gap: 10px; }
.eyebrow { font-size: 12px; letter-spacing: .14em; color: var(--muted); }
h1 { font-family: var(--serif); font-weight: 700; font-size: clamp(28px, 5.4vw, 44px); line-height: 1.15; margin: 0; text-wrap: balance; }
.lede { max-width: 62ch; color: var(--muted); margin: 0; }
.lede b { color: var(--ink); font-weight: 500; }
body::before { content: ""; position: fixed; left: 0; right: 0; top: 0; height: env(safe-area-inset-top, 0px); z-index: 10; background: var(--wall); }
.bar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: rgba(255,255,255,.94); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); border-bottom: 1px solid var(--hair); }
.bar .wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; padding-top: 10px; padding-bottom: 10px; }
.seg { display: inline-flex; background: var(--chip); border-radius: 999px; padding: 3px; gap: 2px; }
.seg button { font: inherit; font-size: 14px; border: 0; background: transparent; color: var(--muted); padding: 6px 14px; border-radius: 999px; cursor: pointer; }
.seg button[aria-pressed="true"] { background: var(--wall); color: var(--ink); box-shadow: 0 1px 2px rgba(31,27,22,.14); }
.seg button:focus-visible, .jump a:focus-visible, .card:focus-visible, .lb button:focus-visible { outline: 2px solid var(--brass); outline-offset: 2px; }
.jump { display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: 14px; }
.jump a { color: var(--muted); text-decoration: none; padding: 2px 0; }
.jump a:hover { color: var(--ink); }
section.hall { padding-top: 28px; padding-bottom: 8px; scroll-margin-top: calc(env(safe-area-inset-top, 0px) + 96px); }
h2 { font-family: var(--serif); font-weight: 600; font-size: 22px; margin: 0 0 4px; letter-spacing: .02em; }
.hall-note { color: var(--muted); font-size: 13px; margin: 0 0 16px; }
.group { display: grid; gap: 10px; padding-top: 18px; padding-bottom: 22px; border-top: 1px solid var(--hair); }
.placard { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.placard h3 { font-family: var(--serif); font-weight: 600; font-size: 18px; margin: 0; }
.placard span { color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.row { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 16px 20px; }
@media (max-width: 520px) { .row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 12px; } }
.card { display: block; width: 100%; background: none; border: 0; padding: 0; margin: 0; cursor: zoom-in; text-align: center; color: inherit; font: inherit; }
.frame { display: block; aspect-ratio: 1 / 1; width: 100%; }
.frame img { display: block; width: 100%; height: 100%; object-fit: contain; }
.cap { display: block; margin-top: 2px; font-size: 12px; color: var(--muted); letter-spacing: .06em; font-variant-numeric: tabular-nums; }
footer { padding-top: 24px; padding-bottom: 40px; color: var(--muted); font-size: 13px; border-top: 1px solid var(--hair); margin-top: 24px; }
/* 放大看 */
.lb { position: fixed; inset: 0; z-index: 20; background: var(--wall); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; box-sizing: border-box; padding: calc(env(safe-area-inset-top, 0px) + 10px) max(12px, env(safe-area-inset-right, 0px)) calc(env(safe-area-inset-bottom, 0px) + 14px) max(12px, env(safe-area-inset-left, 0px)); }
.lb[hidden] { display: none; }
.lb-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.lb-title { font-family: var(--serif); font-size: 18px; font-weight: 600; }
.lb-sub { font-family: var(--sans); font-size: 13px; font-weight: 400; color: var(--muted); margin-left: 8px; }
.lb-stage { min-height: 0; display: flex; align-items: center; justify-content: center; }
.lb-stage img { display: block; width: min(100%, 760px); height: 100%; object-fit: contain; }
.lb-bottom { display: flex; justify-content: center; align-items: center; gap: 10px; flex-wrap: wrap; }
.lb button.nav, .lb button.close { font: inherit; font-size: 14px; border: 1px solid var(--hair); background: var(--wall); color: var(--ink); border-radius: 999px; padding: 7px 16px; cursor: pointer; }
</style>

<header class="wrap intro">
  <div class="eyebrow">R79-PF5 · 网页新画面 · __N__ 张建筑图（每级一张）</div>
  <h1>恶魔与精灵建筑美术馆</h1>
  <p class="lede">屋顶和墙面<b>保持原来的颜色</b>，只改了质感：把发亮的塑料反光压成哑光，表面加上手绘笔触、细颗粒和凹处阴影。交易所恢复彩色屋顶：一级天蓝、二级朱红、三级紫。切到「原图」看改质感之前的样子；点图片放大，放大后也能切换对照。</p>
</header>

<nav class="bar" aria-label="切换与目录">
  <div class="wrap">
    <div class="seg" role="group" aria-label="显示哪一版">
      <button type="button" id="v-new" aria-pressed="true">新质感</button>
      <button type="button" id="v-orig" aria-pressed="false">原图</button>
    </div>
    <div class="jump" id="jump"></div>
  </div>
</nav>

<main class="wrap" id="halls"></main>

<footer class="wrap">图片是游戏里实际用的建筑贴图，每级取一张静止帧，只裁掉了四周的透明边，没有缩放或调色。</footer>

<div class="lb" id="lb" hidden role="dialog" aria-modal="true" aria-labelledby="lb-title">
  <div class="lb-top"><div class="lb-title" id="lb-title"></div><button type="button" class="close" id="lb-close">关闭</button></div>
  <div class="lb-stage" id="lb-stage"><img id="lb-img" alt=""></div>
  <div class="lb-bottom">
    <button type="button" class="nav" id="lb-prev">上一张</button>
    <div class="seg" role="group" aria-label="显示哪一版"><button type="button" id="lb-new" aria-pressed="true">新质感</button><button type="button" id="lb-orig" aria-pressed="false">原图</button></div>
    <button type="button" class="nav" id="lb-next">下一张</button>
  </div>
</div>

<script>
const DATA = __DATA__;
let view = 'new';
try { if (localStorage.getItem('gallery-view') === 'orig') view = 'orig'; } catch (e) {}
const halls = document.getElementById('halls'), jump = document.getElementById('jump');
const lb = document.getElementById('lb'), lbImg = document.getElementById('lb-img'), lbTitle = document.getElementById('lb-title');
const flat = [];
const src = (id, v) => `img/${v || view}/${id}.webp`;
DATA.forEach((sec, si) => {
  const s = document.createElement('section'); s.className = 'hall'; s.id = 'hall-' + (si + 1);
  const count = sec.groups.reduce((a, g) => a + g.items.length, 0);
  s.innerHTML = `<h2>${sec.title}</h2><p class="hall-note">${sec.groups.length} 种建筑 · ${count} 张</p>`;
  const a = document.createElement('a'); a.href = '#' + s.id; a.textContent = sec.title; jump.appendChild(a);
  sec.groups.forEach(g => {
    const box = document.createElement('div'); box.className = 'group';
    const last = g.items[g.items.length - 1].lv;
    box.innerHTML = `<div class="placard"><h3>${g.name}</h3><span>${g.items.length > 1 ? '1–' + last + ' 级' : '1 级'}</span></div>`;
    const row = document.createElement('div'); row.className = 'row';
    g.items.forEach(it => {
      const k = flat.length; flat.push({ ...it, name: g.name });
      const b = document.createElement('button'); b.type = 'button'; b.className = 'card'; b.setAttribute('aria-label', `${g.name} ${it.lv} 级，点开放大`);
      b.innerHTML = `<span class="frame"><img loading="lazy" decoding="async" width="${it.w}" height="${it.h}" alt="${g.name} ${it.lv} 级" data-id="${it.id}" src="${src(it.id)}"></span><span class="cap">${it.lv} 级</span>`;
      b.addEventListener('click', () => openLb(k));
      row.appendChild(b);
    });
    box.appendChild(row); s.appendChild(box);
  });
  halls.appendChild(s);
});
const segs = [['v-new', 'v-orig'], ['lb-new', 'lb-orig']];
let cur = 0, lastFocus = null;
function setView(v) {
  view = v; try { localStorage.setItem('gallery-view', v); } catch (e) {}
  segs.forEach(([a, b]) => { document.getElementById(a).setAttribute('aria-pressed', String(v === 'new')); document.getElementById(b).setAttribute('aria-pressed', String(v === 'orig')); });
  document.querySelectorAll('#halls img[data-id]').forEach(im => { const want = src(im.dataset.id); if (im.getAttribute('src') !== want) im.src = want; });
  if (!lb.hidden) showLb();
}
['v-new', 'lb-new'].forEach(id => document.getElementById(id).addEventListener('click', () => setView('new')));
['v-orig', 'lb-orig'].forEach(id => document.getElementById(id).addEventListener('click', () => setView('orig')));
function showLb() {
  const it = flat[cur];
  lbImg.src = src(it.id); lbImg.alt = `${it.name} ${it.lv} 级`;
  lbImg.style.maxWidth = it.w * 2 + 'px'; lbImg.style.maxHeight = it.h * 2 + 'px';   // 最多放大到两倍，免得糊
  lbTitle.innerHTML = '';
  lbTitle.append(`${it.name} · ${it.lv} 级`);
  const sub = document.createElement('span'); sub.className = 'lb-sub'; sub.textContent = view === 'new' ? '新质感' : '原图'; lbTitle.append(sub);
  new Image().src = src(it.id, view === 'new' ? 'orig' : 'new');   // 预读另一版，切换时不闪
}
function openLb(k) { cur = k; lastFocus = document.activeElement; lb.hidden = false; document.body.style.overflow = 'hidden'; showLb(); document.getElementById('lb-close').focus(); }
function closeLb() { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
function step(d) { cur = (cur + d + flat.length) % flat.length; showLb(); }
document.getElementById('lb-close').addEventListener('click', closeLb);
document.getElementById('lb-prev').addEventListener('click', () => step(-1));
document.getElementById('lb-next').addEventListener('click', () => step(1));
document.getElementById('lb-stage').addEventListener('click', e => { if (e.target.id === 'lb-stage') closeLb(); });
document.addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') closeLb(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });
setView(view);
</script>
'''

body = BODY.replace('__N__', str(n)).replace('__DATA__', json.dumps(data, ensure_ascii=False))
open(os.path.join(G, 'index.html'), 'w', encoding='utf-8').write(body)
# 本机版：补上 doctype、charset 和 viewport；正文直接跟在 style 后面，浏览器会自动补 head/body。
standalone = ('<!doctype html>\n<html lang="zh-CN">\n<meta charset="utf-8">\n'
              '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
              + body + '</html>\n')
open(os.path.join(G, 'standalone.html'), 'w', encoding='utf-8').write(standalone)
print('items', n, 'index', len(body.encode('utf-8')), 'standalone', len(standalone.encode('utf-8')))
