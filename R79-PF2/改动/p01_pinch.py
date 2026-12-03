# R79-PF2 patch 01: multi-touch input for the web host (two-finger pinch zoom), trackpad/ctrl-wheel zoom, block Safari page zoom.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = s.index("function installInput(c){")
b = s.index("\nwindow.addEventListener('resize'", a)
old = s[a:b]
assert "let pressed=false" in old and "emit('TouchStart',{touches:[point],changedTouches:[point]})" in old
new = r"""function installInput(c){
// R79-PF2: every finger is forwarded (the native game routes two touches to its own pinch zoom).
const active=new Map();const t=e=>({identifier:e.pointerId,x:e.clientX,y:e.clientY,clientX:e.clientX,clientY:e.clientY,pageX:e.clientX,pageY:e.clientY});const list=()=>[...active.values()];
c.addEventListener('pointerdown',e=>{e.preventDefault();const point=t(e),g=window.previewEngine?.game,b=g?.state==='start'&&!active.size?g.getStartActionButtons().find(b=>b.id==='startGame'):null;if(b&&point.x>=b.x&&point.x<=b.x+b.w&&point.y>=b.y&&point.y<=b.y+b.h){if(entryPending)return;entryPending=true;audit.touches++;webLoadProgress.beginRoundAssets();(visualsReady?Promise.resolve():ensureVisuals()).then(()=>{entryPending=false;emit('TouchStart',{touches:[point],changedTouches:[point]});emit('TouchEnd',{touches:[],changedTouches:[point]})}).catch(e=>{entryPending=false;webLoadProgress.error(e)});return}if(entryPending)return;wheelEnd();active.set(e.pointerId,point);try{c.setPointerCapture(e.pointerId)}catch(_){}audit.touches++;emit('TouchStart',{touches:list(),changedTouches:[point]})});
c.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;e.preventDefault();const p=t(e),o=active.get(e.pointerId);if(o.clientX===p.clientX&&o.clientY===p.clientY)return;active.set(e.pointerId,p);emit('TouchMove',{touches:list(),changedTouches:[p]})});
for(const [n,evt]of[['pointerup','TouchEnd'],['pointercancel','TouchCancel']])c.addEventListener(n,e=>{e.preventDefault();if(entryPending||!active.has(e.pointerId))return;const p=t(e);active.delete(e.pointerId);emit(evt,{touches:list(),changedTouches:[p]})});
// Desktop: trackpad pinch (ctrl+wheel) and the mouse wheel drive the same native two-finger pinch path.
let wheel=null;function wheelEnd(){if(!wheel)return;clearTimeout(wheel.timer);const w=wheel;wheel=null;emit('TouchEnd',{touches:[],changedTouches:[w.a,w.b]})}
c.addEventListener('wheel',e=>{e.preventDefault();const g=window.previewEngine?.game;if(active.size||entryPending||!g||!['prep','hunt'].includes(g.state))return;const k=Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?.012:.0025));const x=e.clientX,y=e.clientY;if(!wheel){const a={identifier:-901,x:x-60,y,clientX:x-60,clientY:y,pageX:x-60,pageY:y},b={identifier:-902,x:x+60,y,clientX:x+60,clientY:y,pageX:x+60,pageY:y};wheel={a,b,d:120,x,timer:0};emit('TouchStart',{touches:[a,b],changedTouches:[a,b]})}wheel.d=Math.max(12,Math.min(1200,wheel.d*k));const h=wheel.d/2,a={...wheel.a,x:wheel.x-h,clientX:wheel.x-h,pageX:wheel.x-h},b={...wheel.b,x:wheel.x+h,clientX:wheel.x+h,pageX:wheel.x+h};wheel.a=a;wheel.b=b;emit('TouchMove',{touches:[a,b],changedTouches:[a,b]});clearTimeout(wheel.timer);wheel.timer=setTimeout(wheelEnd,180)},{passive:false});
// iOS Safari ignores user-scalable=no; stop its page zoom so the pinch reaches the game.
for(const n of ['gesturestart','gesturechange','gestureend'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});
}"""
s = s[:a] + new + s[b:]
open(p, 'w', encoding='utf-8').write(s)
print('patched installInput', len(old), '->', len(new))
