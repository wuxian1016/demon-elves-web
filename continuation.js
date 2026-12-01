// Visual-only side-dragon registration and approved resource-tree impact.
window.installContinuationVisuals=async function({g,win,T,clock}){
 const manifest=await fetch('dragon-registered.json').then(r=>r.json()),tree=await fetch('tree-impact.json').then(r=>r.json()),images=new Map();
 const files=[...Object.values(manifest.views).flat().map(z=>z.file),...Object.values(manifest.fire).map(z=>z.file),...tree.frames.slice(1).map(z=>'assets/resource-root-alpha-r11/impact/'+z.file)];
 await Promise.all(files.map(async f=>images.set(f,await loadSprite(f))));
 const audit={revision:'v9-continuation-registered-dragon-tree',dragon:[],tree:[],held:0,empty:0,oldCoveredCalls:0,errors:[]},last=new WeakMap(),old=T.Troll.prototype.draw;
 const scales=[null,null,285/227*.65,285/227*.65],center=[0,0,3.5,-4.5];
 T.Troll.prototype.draw=function(c,...args){const a=this,attack=a.actionKind==='attack'&&a.actionAnim>0,side=attack?a.attackSideways:a.sideways;if(!a.dragonEvolved||!side)return old.call(a,c,...args);if(a.dead)return;
  const d=(attack?a.attackFacing:a.facing)<0?2:3,j=attack?Math.min(5,Math.floor(Math.max(0,1-a.actionAnim/a.actionDuration)*6)):0;
  let z=manifest.views[d][j],fx=manifest.fire[j],pick={z,fx,d,j};
  if(!images.has(z.file)||(fx&&!images.has(fx.file))){pick=last.get(a);audit.held++;if(!pick){audit.empty++;return}}else last.set(a,pick);
  ({z,fx}=pick);const k=scales[pick.d],x=a.x+center[pick.d],y=a.y+37;
  c.drawImage(images.get(z.file),x-z.anchor[0]*k,y-z.anchor[1]*k,z.width*k,z.height*k);
  let mouth=null;if(fx&&z.mouth){mouth=[x+(z.mouth[0]-z.anchor[0])*k,y+(z.mouth[1]-z.anchor[1])*k];c.save();c.translate(...mouth);if(pick.d===3)c.scale(-1,1);c.drawImage(images.get(fx.file),-fx.mouth[0]*k,-fx.mouth[1]*k,fx.width*k,fx.height*k);c.restore();}
  if(audit.dragon.length<10000)audit.dragon.push({t:clock.now(),x:a.x,y:a.y,d:pick.d,j:pick.j,requested:j,foot:[x,y],sourceFoot:z.anchor,mouth,body:z.file,fire:fx?.file||null,fireSize:fx?[fx.width*k,fx.height*k]:null,ready:images.has(z.file),duration:a.actionDuration,remaining:a.actionAnim,range:a.breathRange});
 };
 const art=win.woodlandArt,oldTree=art.tree;const seen=new WeakMap();
 art.tree=function(c,t){const now=clock.now(),age=now-t.chopHitAt,eligible=!t.isGuard&&!t.dead&&g.trees.includes(t)&&Number.isFinite(t.chopHitAt),active=eligible&&age>=0&&age<835;
  if(!active){if(seen.has(t)){audit.tree.push({event:'return-idle',t:now,x:t.x,y:t.y,age,dead:t.dead});seen.delete(t)}return oldTree.call(this,c,t);}
  const j=age<130?1:age<235?2:3,z=tree.frames[j],im=images.get('assets/resource-root-alpha-r11/impact/'+z.file);
  if(!im){audit.errors.push('unready tree frame');return oldTree.call(this,c,t)}
  const n=Math.abs(Math.round(t.x*7+t.y*3)),size=80+n%10,iw=n%2?410:424,ih=367,oldScale=Math.min(size/iw,size*1.1/ih),nativeVisible=(n%2?345:346)*oldScale,k=nativeVisible/500,root=[t.x,t.y+23-7*oldScale];
  c.drawImage(im,root[0]-z.anchorX*k,root[1]-z.anchorY*k,tree.size[0]*k,tree.size[1]*k);
  const serial=String(t.chopHitAt)+':'+j;if(seen.get(t)!==serial){seen.set(t,serial);audit.tree.push({event:'hit-frame',t:now,hitAt:t.chopHitAt,age,j,x:t.x,y:t.y,root,wood:t.wood,file:z.file,isGuard:t.isGuard});}
  return true;
 };
 return {audit,images,manifest,tree,scope:'side dragon attack/idle registration only; genuine movement cels still missing; tree draws read native chopHitAt only'};
};
