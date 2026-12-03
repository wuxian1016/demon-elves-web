/* Optional in-game still-art inspection; never modifies the engine/view or its animated cels. */
(()=>{
'use strict';
const roles=[{"id":"elf","label":"精灵","file":"elf.png","worldHeight":69,"pixels":[108,138],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/elf.png","sha256":"0394b1a294b4b40673fa0dbb5a6bf90da4b2214ea4496476636fc59ab86f8ac8"},{"id":"worker","label":"伐木工","file":"worker.png","worldHeight":52,"pixels":[91,104],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/worker.png","sha256":"e4f845252f841aeac5dc5bff2c147faa3118a545121a0b709200c0d06d5f3998"},{"id":"ghostelf","label":"幽灵精灵","file":"ghostelf.png","worldHeight":62,"pixels":[96,124],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/ghostelf.png","sha256":"330c3181ad8ccc09c4b23e254712f5f94963b811415527bbc5fad6f1d21a5cfa"},{"id":"ghostmech","label":"幽灵机器人","file":"ghostmech.png","worldHeight":110,"pixels":[213,220],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/ghostmech.png","sha256":"bdc20c58663f80e7ec8c4dbbb9dfa9e371c5039deed2d8782d4b4ed1d97b680b"},{"id":"relic","label":"圣物精灵","file":"relic.png","worldHeight":94,"pixels":[132,188],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/relic.png","sha256":"01385b4bf83c3e8e314f5454e251b85290363473b7208e82b5a216745a8d3a44"},{"id":"robot","label":"普通机器人","file":"robot.png","worldHeight":94,"pixels":[197,188],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/robot.png","sha256":"c46947a5547617635f7bbd7d5c1e61208f0a2f547e48c1b2cddb2609a40842d9"},{"id":"tank","label":"坦克","file":"tank.png","worldHeight":84,"pixels":[133,168],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/tank.png","sha256":"d555fb57b0c1215aa159acd4def4cc426edaeb306f41590335107e017e51620c"},{"id":"demon1","label":"一段恶魔","file":"demon1.png","worldHeight":110,"pixels":[227,220],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/demon1.png","sha256":"ae146cddbb7fc243c001684d3bbff65ebb388f511b9d6e295cd9f00e0101bba0"},{"id":"demon2","label":"二段恶魔","file":"demon2.png","worldHeight":149,"pixels":[302,298],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/demon2.png","sha256":"e2d90bd9173e31366454926e8a27c2f6d1698478bda88d51d0eaa6067ca87a91"},{"id":"dragon","label":"龙","file":"dragon.png","worldHeight":178,"pixels":[377,356],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/dragon.png","sha256":"7710f711024947802f17a8ceecb774e069e4ffabe72773d2c3c012d827fac83c"},{"id":"stone","label":"石头人","file":"stone.png","worldHeight":118,"pixels":[276,236],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/stone.png","sha256":"f5b3201980025340323316a0a7ab94a8568cf464b605fb09c203ef9d81dd1d19"},{"id":"hound","label":"猎犬","file":"hound.png","worldHeight":51,"pixels":[82,102],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/hound.png","sha256":"8d74d59057664dc39e750f29a52edfcccea5d3e138f771a4301472d7f4899213"},{"id":"mini","label":"小恶魔","file":"mini.png","worldHeight":60,"pixels":[93,120],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/mini.png","sha256":"431f3cb8e733948c14131cdbabd4b473926fc54a97233543fe2aabc352ee6106"},{"id":"slime","label":"史莱姆","file":"slime.png","worldHeight":27,"pixels":[57,54],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/slime.png","sha256":"1051347823e67f45784f0d7a5b7de0efa3ae4b438a5f23779e896cb812d19443"},{"id":"ranged","label":"远程巨魔","file":"ranged.png","worldHeight":52,"pixels":[85,104],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/ranged.png","sha256":"1ad1b6c722f2f45b955d240c13209baa6fb62bf898b1867db7fcf79842a560a0"},{"id":"bat","label":"蝙蝠","file":"bat.png","worldHeight":57,"pixels":[165,114],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/bat.png","sha256":"96758fbcc83a4c77ad5118e7a01d768ade926db74bf1dfcfa2ca23e546ef0281"},{"id":"griffin","label":"狮鹫","file":"griffin.png","worldHeight":74,"pixels":[157,148],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/griffin.png","sha256":"2925e8d06c2cb65e47d11d472d0523e404563cdf9190267930204a65d45529ee"},{"id":"mammoth","label":"猛犸","file":"mammoth.png","worldHeight":95,"pixels":[196,190],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/mammoth.png","sha256":"9bfa19f0ed69ee44e9ac6c656faf7547d1a1983b9f15fa718d7c865116fa4160"},{"id":"hound-up","label":"进化猎犬","file":"hound-up.png","worldHeight":61,"pixels":[101,122],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/hound-up.png","sha256":"73cf875c8b79c7ff46bd0f451a926d623c1d36283e6809882c7e58f592733719"},{"id":"mini-up","label":"强化小恶魔","file":"mini-up.png","worldHeight":82,"pixels":[126,164],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/mini-up.png","sha256":"491ed0961d7db4dd4e126880b346bd5db8e84286052f71e56e6f3fab899af1be"},{"id":"slime-up","label":"龙阶段史莱姆","file":"slime-up.png","worldHeight":42,"pixels":[91,84],"pxPerWorldUnit":2,"pose":"exact shown on approved static board","asset":"assets/approved-roles-r43/slime-up.png","sha256":"38f8eceae9486190e19a0efb3d066da750ed101284a7e02b03b194c806f6a7de"}];
const css=document.createElement('style');
css.textContent=`
 html.r43-role-open,html.r43-role-open body{touch-action:pan-x pan-y}
 #r43-role-btn{position:fixed;z-index:700;right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));font:600 13px system-ui;background:#244334;border:1px solid #ddd8b3;color:#fff9de;border-radius:10px;padding:9px 11px;max-width:42vw}
 #r43-role-dlg{color:#fff7d9;box-sizing:border-box;background:#122a23;border:1px solid #c5cf9b;border-radius:14px;padding:12px;width:min(94vw,1100px);max-width:none;max-height:min(92dvh,690px);margin:auto;font:14px system-ui;overflow:hidden}
 #r43-role-dlg::backdrop{background:#071611b8}
 #r43-role-dlg h2{margin:0;font-size:20px;line-height:1.15}
 #r43-role-dlg header{display:flex;gap:8px;justify-content:space-between;align-items:flex-start}
 #r43-role-dlg p{margin:5px 0 8px;color:#e2e9cb;font-size:12px}
 #r43-role-dlg button{background:#294b38;border:1px solid #a6b284;color:#fff8d5;border-radius:9px;padding:8px 10px;white-space:nowrap}
 #r43-role-status{font-variant-numeric:tabular-nums}
 #r43-role-scroll{height:min(58dvh,385px);overflow-x:auto;overflow-y:hidden;overscroll-behavior:contain;touch-action:pan-x;scrollbar-color:#93a568 #224336;background-color:#335138;background-size:cover;background-position:center;border:solid 1px #8a9d72;border-radius:8px}
 #r43-role-row{display:flex;align-items:flex-end;gap:15px;width:max-content;min-width:100%;height:100%;padding:0 16px;box-sizing:border-box;background:linear-gradient(0deg,#162a24e8 0%,transparent 76%)}
 #r43-role-dlg figure{display:grid;justify-items:center;grid-template-rows:auto 42px;place-content:end center;margin:0 0 8px;color:#fff;font-size:13px;min-width:64px}
 #r43-role-dlg figure img{display:block;object-fit:contain;max-height:none;max-width:none}
 #r43-role-dlg figcaption{border-top:1px solid #eadbb8;text-align:center;padding:3px 1px 0;text-shadow:0 1px 2px black;white-space:nowrap}
 #r43-role-dlg small{font-size:10px;color:#efe4bf}
 #r43-role-pager{display:flex;align-items:center;justify-content:space-between;margin-top:7px;gap:6px}
 #r43-role-scroll[aria-busy=true] #r43-role-row{visibility:hidden}
 @media(max-height:460px){#r43-role-dlg{padding:8px}#r43-role-scroll{height:60dvh}#r43-role-dlg h2{font-size:17px}}
`;
document.head.append(css);
const button=document.createElement('button');button.type='button';button.id='r43-role-btn';button.textContent='新角色立绘预览';button.setAttribute('aria-haspopup','dialog');button.hidden=true;document.body.append(button);
const D=document.createElement('dialog');D.id='r43-role-dlg';D.setAttribute('aria-labelledby','r43-role-title');
D.innerHTML=`<header><div><h2 id="r43-role-title">新角色立绘预览</h2><p>21 个已确认静态立绘 · 同一世界比例。实战仍用现有动作，不会在转向或攻击时切图。</p></div><button id="r43-role-close" type="button">返回游戏菜单</button></header><div id="r43-role-scroll" aria-label="向左右滑动看全部角色" tabindex="0"><div id="r43-role-row"></div></div><div id="r43-role-pager"><button id="r43-role-left" type="button">向左</button><div id="r43-role-status" role="status" aria-live="polite">正在准备立绘</div><button id="r43-role-right" type="button">向右</button></div>`;
document.body.append(D);
const get=s=>D.querySelector('#r43-role-'+s);
const scroll=get('scroll'), row=get('row'), stat=get('status'), close=get('close');
let promise,done=0,livePreviewBackground=null,audit={opened:0,decoded:[],failed:[],redraws:0,worldScale:1};
function ready(){const g=window.previewEngine?.game;return !!(g&&['prep','hunt'].includes(g.state)&&g.sessionMenuOpen&&!g.saveSlotsPanel&&!g.audioSettingsOpen&&!g.roundStarting&&!g.roundLoading591&&!g.demonPanel&&!g.allyDataPanel&&!g.relicPanel&&document.querySelector('#loading')?.hidden)}
function sceneSurface(src){
 if(!src?.width)return null;
 // This one-time background copy never modifies the canvas or the game's camera.
 try{const c=document.createElement('canvas');const s=Math.min(1,700/src.width);c.width=Math.round(src.width*s);c.height=Math.round(src.height*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.84)}catch(_){return null}
}
function layout(){
 const h=scroll.clientHeight||200, scale=Math.min(1,Math.max(.42,(h-56)/Math.max(...roles.map(u=>u.worldHeight))));audit.worldScale=scale;
 for(const [i,f] of [...row.children].entries()){
  const z=roles[i],img=f.querySelector('img');
  img.style.width=(z.pixels[0]/2*scale)+'px';img.style.height=(z.pixels[1]/2*scale)+'px';
 }
}
function init(){
 if(promise)return promise;done=0;audit.decoded=[];audit.failed=[];scroll.setAttribute('aria-busy','true');row.replaceChildren();stat.textContent='准备 0 / 21';
 promise=Promise.all(roles.map(z=>{
   const f=document.createElement('figure'),img=new Image(),info=document.createElement('figcaption');
   img.alt=z.label;img.dataset.role=z.id;
   info.append(document.createTextNode(z.label),document.createElement('br'));
   const n=document.createElement('small');n.textContent=z.worldHeight+' 世界单位';info.append(n);f.append(img,info);row.append(f);
   return new Promise((resolve,reject)=>{img.onload=()=>{if(img.naturalWidth!==z.pixels[0]||img.naturalHeight!==z.pixels[1])return reject(Error('invalid geometry '+z.id));audit.decoded.push(z.id);stat.textContent='准备 '+ ++done+' / 21';resolve()};img.onerror=()=>{audit.failed.push(z.id);reject(Error('asset failed '+z.id))};img.src=z.asset;});
 })).then(()=>{stat.textContent='21 / 21 · '+(audit.worldScale===1?'原比例':'等比适应屏幕');scroll.setAttribute('aria-busy','false');layout()}).catch(()=>{stat.textContent='立绘没加载完，关闭后重试';promise=null});
 layout();return promise;
}
button.onclick=()=>{
 if(!ready()||D.open)return;
 const g=window.previewEngine.game,background=livePreviewBackground||sceneSurface(g.pauseBackdrop||g.canvas);
 if(background){scroll.style.backgroundImage='url('+background+')';audit.redraws++}
 D.showModal();document.documentElement.classList.add('r43-role-open');audit.opened++;close.focus();layout();void init();
};
close.onclick=()=>D.close();
D.addEventListener('close',()=>{document.documentElement.classList.remove('r43-role-open');if(ready())button.focus()});
get('left').onclick=()=>scroll.scrollBy({left:-Math.max(150,scroll.clientWidth*.8),behavior:'smooth'});
get('right').onclick=()=>scroll.scrollBy({left:Math.max(150,scroll.clientWidth*.8),behavior:'smooth'});
window.addEventListener('resize',()=>{if(D.open){layout();if(done===21)stat.textContent='21 / 21 · '+(audit.worldScale===1?'原比例':'等比适应屏幕')}});
window.addEventListener('pointerdown',e=>{
 const g=window.previewEngine?.game;if(!g||g.sessionMenuOpen||g.state==='start')return;
 const r=g.sessionMenuRect?.();if(!r||e.target!==g.canvas||e.clientX<r.x||e.clientX>r.x+r.w||e.clientY<r.y||e.clientY>r.y+r.h)return;
 livePreviewBackground=sceneSurface(g.canvas);
},{capture:true,passive:true});
setInterval(()=>{const enabled=ready();if(button.hidden===enabled)button.hidden=!enabled;if(!enabled&&D.open)D.close()},200);
if(['localhost','127.0.0.1'].includes(location.hostname))window.r43RolePreviewQA={audit,roles};
})();
