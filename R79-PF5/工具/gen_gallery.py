#!/usr/bin/env python3
"""白底建筑美术馆：从 gallery/gallery.json（静态图）和 gallery/anim.json（动画，gen_anim_pf5.py 生成）生成
   gallery/index.html       —— 发布用页面（不带 doctype/html/body，发布时外面会包一层）
   gallery/standalone.html  —— 本机直接双击打开的版本（带 doctype 和 charset）
静态图在 gallery/img/{new,orig}/<id>.webp；动画帧条在 gallery/anim/{new,orig}/<id>.webp
（一行正方形格子，新旧两版同一裁切框，所以切换时停在同一帧）。"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
G = os.path.join(HERE, 'gallery')
still = json.load(open(os.path.join(G, 'gallery.json'), encoding='utf-8'))
anim = json.load(open(os.path.join(G, 'anim.json'), encoding='utf-8'))
n_still = sum(len(g['items']) for s in still for g in s['groups'])

def a_item(m, cap):
    return {'kind': 'anim', 'id': m['id'], 'lv': m['lv'], 'n': m['n'], 'cell': m['cell'], 'seq': m['seq'], 'cap': cap}
fire_groups = []
for key, name in (('tower', '箭塔'), ('cannonTower', '炮塔'), ('anti', '防空塔')):
    items = [a_item(m, '%d 级' % m['lv']) for m in anim if m['group'] == 'fire' and m['id'].startswith('fire-%s-' % key)]
    fire_groups.append({'key': key, 'name': name, 'tag': '1–6 级 · 开火', 'items': items})
place_items = [dict(a_item(m, m['name']), name=m['name']) for m in anim if m['group'] == 'place']
SECTIONS = [
    {'title': '开火动画', 'note': '3 种塔 · 18 段。每帧时长和游戏里一样；两次开火之间的停顿是为了方便看，游戏里按攻击间隔。防空塔左右两管轮流开火', 'groups': fire_groups},
    {'title': '放置动画', 'note': '19 种建筑 · 每段 4 帧，50 / 75 / 85 / 55 毫秒：放下建筑时先压扁、再弹起、最后落稳', 'groups': [{'key': 'place', 'name': '放下建筑时的落地动画', 'tag': '19 种', 'items': place_items}]},
]
for s in still:
    gs = []
    for g in s['groups']:
        last = g['items'][-1]['lv']
        gs.append({'key': g['key'], 'name': g['name'], 'tag': ('1–%d 级' % last) if len(g['items']) > 1 else '1 级',
                   'items': [{'kind': 'still', 'id': it['id'], 'lv': it['lv'], 'w': it['w'], 'h': it['h'], 'cap': '%d 级' % it['lv']} for it in g['items']]})
    SECTIONS.append({'title': s['title'], 'note': '%d 种建筑 · %d 张' % (len(gs), sum(len(g['items']) for g in gs)), 'groups': gs})

BODY = r'''<title>恶魔与精灵建筑美术馆</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600;700&family=Noto+Sans+SC:wght@400;500&display=swap">
<style>
/* 布局：白色展墙。每种建筑一块铭牌（名称、等级范围），下面一排；顶部一条吸顶的切换栏。只做白底一种配色（用户点名要白底）。
   动画用帧条：一张图里横排各帧，用 object-position 切到第几帧。 */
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
h2 .moving { font-family: var(--sans); font-size: 12px; font-weight: 500; letter-spacing: .08em; color: var(--brass); border: 1px solid currentColor; border-radius: 999px; padding: 1px 8px; margin-left: 10px; vertical-align: 3px; }
.hall-note { color: var(--muted); font-size: 13px; margin: 0 0 16px; max-width: 70ch; }
.group { display: grid; gap: 10px; padding-top: 18px; padding-bottom: 22px; border-top: 1px solid var(--hair); }
.placard { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.placard h3 { font-family: var(--serif); font-weight: 600; font-size: 18px; margin: 0; }
.placard span { color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.row { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 16px 20px; }
@media (max-width: 520px) { .row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 12px; } }
.card { display: block; width: 100%; background: none; border: 0; padding: 0; margin: 0; cursor: zoom-in; text-align: center; color: inherit; font: inherit; }
.frame { display: block; aspect-ratio: 1 / 1; width: 100%; }
.frame img { display: block; width: 100%; height: 100%; object-fit: contain; }
.frame img.strip { object-fit: cover; object-position: 0% 50%; }
.cap { display: block; margin-top: 2px; font-size: 12px; color: var(--muted); letter-spacing: .06em; font-variant-numeric: tabular-nums; }
footer { padding-top: 24px; padding-bottom: 40px; color: var(--muted); font-size: 13px; border-top: 1px solid var(--hair); margin-top: 24px; }
/* 放大看 */
.lb { position: fixed; inset: 0; z-index: 20; background: var(--wall); display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; gap: 8px; box-sizing: border-box; padding: calc(env(safe-area-inset-top, 0px) + 10px) max(12px, env(safe-area-inset-right, 0px)) calc(env(safe-area-inset-bottom, 0px) + 14px) max(12px, env(safe-area-inset-left, 0px)); }
.lb[hidden] { display: none; }
.lb-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.lb-title { font-family: var(--serif); font-size: 18px; font-weight: 600; }
.lb-sub { font-family: var(--sans); font-size: 13px; font-weight: 400; color: var(--muted); margin-left: 8px; }
.lb-stage { min-height: 0; display: flex; align-items: center; justify-content: center; }
.lb-stage img { display: block; width: min(100%, 760px); height: 100%; object-fit: contain; }
.lb-stage img.strip { object-fit: cover; object-position: 0% 50%; }
.lb-anim { display: flex; justify-content: center; align-items: center; gap: 8px; flex-wrap: wrap; }
.lb-anim[hidden] { display: none; }
.lb-anim .flabel { min-width: 9.5em; text-align: center; font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.lb-bottom { display: flex; justify-content: center; align-items: center; gap: 10px; flex-wrap: wrap; }
.lb button.nav, .lb button.close, .lb button.ctl { font: inherit; font-size: 14px; border: 1px solid var(--hair); background: var(--wall); color: var(--ink); border-radius: 999px; padding: 7px 16px; cursor: pointer; }
.lb button.ctl { padding: 6px 12px; }
.lb button.ctl[aria-pressed="true"] { border-color: var(--brass); color: var(--brass); }
.lb button.ctl:disabled { opacity: .4; cursor: default; }
</style>

<header class="wrap intro">
  <div class="eyebrow">R79-PF5 · 网页新画面 · __NA__ 段动画 + __NS__ 张建筑图</div>
  <h1>恶魔与精灵建筑美术馆</h1>
  <p class="lede">屋顶和墙面<b>保持原来的颜色</b>，只改了质感：把发亮的塑料反光压成哑光，表面加上手绘笔触、细颗粒和凹处阴影。交易所恢复彩色屋顶：一级天蓝、二级朱红、三级紫。前两个展区是<b>会动的</b>：塔的开火动画和放下建筑时的落地动画，帧序和每帧时长取自游戏。切到「原图」看改质感之前的样子；点开可以暂停、逐帧看、慢放，也能切换对照。</p>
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

<footer class="wrap">图片是游戏里实际用的建筑贴图。静态图每级取一张静止帧；动画用游戏里同一套帧，新旧两版用同一个裁切框。只裁掉了四周的透明边，没有缩放或调色。</footer>

<div class="lb" id="lb" hidden role="dialog" aria-modal="true" aria-labelledby="lb-title">
  <div class="lb-top"><div class="lb-title" id="lb-title"></div><button type="button" class="close" id="lb-close">关闭</button></div>
  <div class="lb-stage" id="lb-stage"><img id="lb-img" alt=""></div>
  <div class="lb-anim" id="lb-anim" hidden>
    <button type="button" class="ctl" id="a-play" aria-pressed="false">暂停</button>
    <button type="button" class="ctl" id="a-prev">上一帧</button>
    <span class="flabel" id="a-label"></span>
    <button type="button" class="ctl" id="a-next">下一帧</button>
    <button type="button" class="ctl" id="a-slow" aria-pressed="false">慢放 ¼</button>
  </div>
  <div class="lb-bottom">
    <button type="button" class="nav" id="lb-prev">上一个</button>
    <div class="seg" role="group" aria-label="显示哪一版"><button type="button" id="lb-new" aria-pressed="true">新质感</button><button type="button" id="lb-orig" aria-pressed="false">原图</button></div>
    <button type="button" class="nav" id="lb-next">下一个</button>
  </div>
</div>

<script>
const DATA = __DATA__;
let view = 'new';
try { if (localStorage.getItem('gallery-view') === 'orig') view = 'orig'; } catch (e) {}
const $ = id => document.getElementById(id);
const halls = $('halls'), jump = $('jump'), lb = $('lb'), lbImg = $('lb-img'), lbTitle = $('lb-title'), lbStage = $('lb-stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flat = [], anims = [];
const src = (it, v) => `${it.kind === 'anim' ? 'anim' : 'img'}/${v || view}/${it.id}.webp`;
const cycleOf = it => it.seq.reduce((a, s) => a + s[1], 0);
function posFor(it, t) { let x = t % it.cycle; for (let p = 0; p < it.seq.length; p++) { if (x < it.seq[p][1]) return p; x -= it.seq[p][1]; } return 0; }
function showFrame(img, it, f) { img.style.objectPosition = (it.n > 1 ? f / (it.n - 1) * 100 : 0) + '% 50%'; }
DATA.forEach((sec, si) => {
  const s = document.createElement('section'); s.className = 'hall'; s.id = 'hall-' + (si + 1);
  const moving = sec.groups[0].items[0].kind === 'anim';
  s.innerHTML = `<h2>${sec.title}${moving ? '<span class="moving">会动</span>' : ''}</h2><p class="hall-note">${sec.note}</p>`;
  const a = document.createElement('a'); a.href = '#' + s.id; a.textContent = sec.title; jump.appendChild(a);
  sec.groups.forEach(g => {
    const box = document.createElement('div'); box.className = 'group';
    box.innerHTML = `<div class="placard"><h3>${g.name}</h3><span>${g.tag}</span></div>`;
    const row = document.createElement('div'); row.className = 'row';
    g.items.forEach(it0 => {
      const k = flat.length, it = { ...it0, name: it0.name || g.name }; flat.push(it);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'card';
      const label = it.kind === 'anim' ? (g.key === 'place' ? `${it.name}落地动画` : `${it.name} ${it.lv} 级开火动画`) : `${it.name} ${it.lv} 级`;
      b.setAttribute('aria-label', label + '，点开放大');
      const w = it.kind === 'anim' ? it.cell * it.n : it.w, h = it.kind === 'anim' ? it.cell : it.h;
      b.innerHTML = `<span class="frame"><img loading="lazy" decoding="async" width="${w}" height="${h}" alt="${label}" data-k="${k}" ${it.kind === 'anim' ? 'class="strip"' : ''} src="${src(it)}"></span><span class="cap">${it.cap}</span>`;
      b.addEventListener('click', () => openLb(k));
      if (it.kind === 'anim') { it.cycle = cycleOf(it); it.offs = (anims.length * 337) % it.cycle; it.img = b.querySelector('img'); it.vis = false; it.shown = -1; anims.push(it); }
      row.appendChild(b);
    });
    box.appendChild(row); s.appendChild(box);
  });
  halls.appendChild(s);
});
// 只让看得见的动画走帧
const io = new IntersectionObserver(es => es.forEach(e => { flat[+e.target.dataset.k].vis = e.isIntersecting; }), { rootMargin: '120px 0px' });
anims.forEach(it => io.observe(it.img));
const L = { it: null, playing: true, slow: false, t: 0, f: 0 };
let last = performance.now();
function tick(now) {
  const dt = Math.min(100, now - last); last = now;
  if (!reduce && lb.hidden) for (const it of anims) {
    if (!it.vis) continue;
    const f = it.seq[posFor(it, now + it.offs)][0];
    if (f !== it.shown) { it.shown = f; showFrame(it.img, it, f); }
  }
  if (!lb.hidden && L.it && L.playing) { L.t += dt * (L.slow ? 0.25 : 1); const p = posFor(L.it, L.t), f = L.it.seq[p][0]; if (f !== L.f || L.p !== p) { L.f = f; L.p = p; paintLb(); } }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const segs = [['v-new', 'v-orig'], ['lb-new', 'lb-orig']];
let cur = 0, lastFocus = null;
function setView(v) {
  view = v; try { localStorage.setItem('gallery-view', v); } catch (e) {}
  segs.forEach(([a, b]) => { $(a).setAttribute('aria-pressed', String(v === 'new')); $(b).setAttribute('aria-pressed', String(v === 'orig')); });
  document.querySelectorAll('#halls img[data-k]').forEach(im => { const want = src(flat[+im.dataset.k]); if (im.getAttribute('src') !== want) im.src = want; });
  if (!lb.hidden) showLb(false);
}
['v-new', 'lb-new'].forEach(id => $(id).addEventListener('click', () => setView('new')));
['v-orig', 'lb-orig'].forEach(id => $(id).addEventListener('click', () => setView('orig')));
function fitLb() {
  const it = flat[cur];
  if (it.kind === 'anim') { const side = Math.max(80, Math.min(lbStage.clientWidth, lbStage.clientHeight, it.cell * 2)); lbImg.style.width = lbImg.style.height = side + 'px'; lbImg.style.maxWidth = lbImg.style.maxHeight = ''; }
  else { lbImg.style.width = lbImg.style.height = ''; lbImg.style.maxWidth = it.w * 2 + 'px'; lbImg.style.maxHeight = it.h * 2 + 'px'; }   // 最多放大到两倍，免得糊
}
function paintLb() {
  const it = L.it; showFrame(lbImg, it, L.f);
  $('a-label').textContent = `第 ${L.f + 1} / ${it.n} 帧` + (L.playing ? (L.slow ? ' · 慢放' : '') : ' · 已暂停');
}
function syncCtl() {
  $('a-play').textContent = L.playing ? '暂停' : '播放'; $('a-play').setAttribute('aria-pressed', String(!L.playing));
  $('a-slow').setAttribute('aria-pressed', String(L.slow)); $('a-prev').disabled = $('a-next').disabled = L.playing;
}
function showLb(reset) {
  const it = flat[cur];
  lbImg.className = it.kind === 'anim' ? 'strip' : ''; lbImg.src = src(it);
  lbImg.alt = it.kind === 'anim' ? `${it.name}${it.id.startsWith('place') ? '落地动画' : ` ${it.lv} 级开火动画`}` : `${it.name} ${it.lv} 级`;
  lbTitle.innerHTML = '';
  lbTitle.append(it.kind === 'anim' ? (it.id.startsWith('place') ? `${it.name} · 落地动画` : `${it.name} · ${it.lv} 级开火`) : `${it.name} · ${it.lv} 级`);
  const sub = document.createElement('span'); sub.className = 'lb-sub'; sub.textContent = view === 'new' ? '新质感' : '原图'; lbTitle.append(sub);
  new Image().src = src(it, view === 'new' ? 'orig' : 'new');   // 预读另一版，切换时不闪
  $('lb-anim').hidden = it.kind !== 'anim';
  if (it.kind === 'anim') { if (reset) { L.it = it; L.t = 0; L.p = 0; L.f = it.seq[0][0]; L.playing = !reduce; } syncCtl(); paintLb(); } else { L.it = null; lbImg.style.objectPosition = ''; }
  fitLb();
}
function openLb(k) { cur = k; lastFocus = document.activeElement; lb.hidden = false; document.body.style.overflow = 'hidden'; showLb(true); $('lb-close').focus(); }
function closeLb() { lb.hidden = true; document.body.style.overflow = ''; L.it = null; if (lastFocus) lastFocus.focus(); }
function stepItem(d) { cur = (cur + d + flat.length) % flat.length; showLb(true); }
function stepFrame(d) { if (!L.it || L.playing) return; L.f = (L.f + d + L.it.n) % L.it.n; paintLb(); }
$('a-play').addEventListener('click', () => {
  if (!L.it) return; L.playing = !L.playing;
  if (L.playing) { let t = 0; for (const [f, ms] of L.it.seq) { if (f === L.f) break; t += ms; } L.t = t; L.p = undefined; }   // 从停下的那一帧接着放
  syncCtl(); paintLb();
});
$('a-slow').addEventListener('click', () => { L.slow = !L.slow; syncCtl(); if (L.it) paintLb(); });
$('a-prev').addEventListener('click', () => stepFrame(-1));
$('a-next').addEventListener('click', () => stepFrame(1));
$('lb-close').addEventListener('click', closeLb);
$('lb-prev').addEventListener('click', () => stepItem(-1));
$('lb-next').addEventListener('click', () => stepItem(1));
lbStage.addEventListener('click', e => { if (e.target === lbStage) closeLb(); });
addEventListener('resize', () => { if (!lb.hidden) fitLb(); });
document.addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLb();
  else if (e.key === 'ArrowLeft') stepItem(-1); else if (e.key === 'ArrowRight') stepItem(1);
  else if (L.it && e.key === ' ') { e.preventDefault(); $('a-play').click(); }
  else if (L.it && e.key === ',') stepFrame(-1); else if (L.it && e.key === '.') stepFrame(1);
});
setView(view);
</script>
'''

body = (BODY.replace('__NA__', str(len(anim))).replace('__NS__', str(n_still))
        .replace('__DATA__', json.dumps(SECTIONS, ensure_ascii=False, separators=(',', ':'))))
open(os.path.join(G, 'index.html'), 'w', encoding='utf-8').write(body)
# 本机版：补上 doctype、charset 和 viewport；正文直接跟在 style 后面，浏览器会自动补 head/body。
standalone = ('<!doctype html>\n<html lang="zh-CN">\n<meta charset="utf-8">\n'
              '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
              + body + '</html>\n')
open(os.path.join(G, 'standalone.html'), 'w', encoding='utf-8').write(standalone)
print('animations', len(anim), 'stills', n_still, 'index', len(body.encode('utf-8')), 'standalone', len(standalone.encode('utf-8')))
