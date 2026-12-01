/* Visual-only observer. All images loaded before replacing draw paths. No update/AI/hit/cooldown mutation. */
window.installTowerActions=async function({g,win,T,buildings,manifest}){
 const M=manifest||await(await fetch('tower-actions.json')).json(),art=win.woodlandArt;
 const loaded=new Map();const paths=new Set([...Object.values(M.towers).flatMap(v=>[...v.frames,...(v.projectile?[v.projectile]:[])]),...Object.values(M.supports).flatMap(v=>[v.body,...v.frames]),...M.netFlights]);
 await Promise.all([...paths].map(async p=>loaded.set(p,await loadSprite(p))));
 const audit={scope:M.scope,shots:[],draws:{},support:[],projectiles:0,netFlights:0,emptyFrames:0,oldCoveredCalls:0,errors:[]},shots=new WeakMap(),owners=new WeakMap(),support=new WeakMap();let selected=null;
 const now=()=>Number.isFinite(g.supportTime)?g.supportTime:0,key=b=>b?.airDefenseKindBN==='antiAir'?'anti':b?.airDefenseKindBN==='net'?'net':b?.type;
 const covered=b=>b&&b.level===3&&!!(M.towers[key(b)]||M.supports[key(b)]);
 function geometry(b,q){const box=q.bodyBounds,d=buildings.dimensions(b,key(b),{width:box[2]-box[0],height:box[3]-box[1]}),s=d.w/(box[2]-box[0]);return {s,x:b.x-q.anchor[0]*s,y:b.y+d.drop-q.anchor[1]*s};}
 function fire(b,target,p){if(!covered(b)||!M.towers[key(b)])return;const k=key(b),q=M.towers[k],d=geometry(b,q),t=now();shots.set(b,{t,target});if(p)owners.set(p,{b,t,start:{x:d.x+q.muzzle[0]*d.s,y:d.y+q.muzzle[1]*d.s},distance:Math.max(1,Math.hypot(target.x-p.x,target.y-p.y))});audit.shots.push({t,key:k,level:b.level,world:[b.x,b.y],muzzle:[d.x+q.muzzle[0]*d.s,d.y+q.muzzle[1]*d.s],target:[target.x,target.y],damage:p?.damage??0,cooldown:b.attackCd});}
 win.__towerShotVisual=(p,b)=>{try{fire(b,p.target,p)}catch(e){audit.errors.push(String(e))}};
 const oldTick=win.batAirDefenseBN.tick;
 win.batAirDefenseBN.tick=function(...args){const before=args[0].airDefenseActionsBN?.at(-1),result=oldTick.apply(this,args),after=args[0].airDefenseActionsBN?.at(-1);if(after&&after!==before&&after.kind==='net'){try{fire(after.source,after.target)}catch(e){audit.errors.push(String(e))}}return result;};
 const oldBody=art.building;
 art.building=function(c,b,...rest){
  if(g.selectedBuilding!==selected){selected=g.selectedBuilding;if(covered(selected)&&M.supports[key(selected)]){support.set(selected,now());audit.support.push({key:key(selected),t:now(),trigger:'native selectedBuilding transition'});}}
  if(!covered(b))return oldBody.call(this,c,b,...rest);
  const k=key(b),q=M.towers[k]||M.supports[k],d=geometry(b,q),shot=shots.get(b),age=shot?now()-shot.t:Infinity;let index=0;
  if(M.towers[k]){
   if(k==='iceTower'||k==='manaTower'){
    // Native first shot is immediate. Never delay gameplay to invent an anticipation.
    if(age<110)index=11;
    else if(shot&&b.attackCd>0&&b.attackCd<=240&&!shot.target.dead&&Math.hypot(shot.target.x-b.x,shot.target.y-b.y)<=b.range)index=Math.min(11,Math.floor((1-b.attackCd/240)*12));
   }else if(age>=0&&age<240)index=[2,3,4,5][Math.min(3,Math.floor(age/60))];
   else if(shot&&b.attackCd>0&&b.attackCd<=100&&!shot.target.dead)index=1;
  }
  const p=M.towers[k]?q.frames[index]:q.body,im=loaded.get(p);if(!im){audit.emptyFrames++;throw Error('Tower frame missing '+p)}
  c.save();c.drawImage(im,d.x,d.y,im.width*d.s,im.height*d.s);
  if(M.supports[k]){const age=now()-(support.get(b)??-Infinity),i=Math.floor(age*18/1000);if(i>=0&&i<q.frames.length){const fx=loaded.get(q.frames[i]);c.drawImage(fx,d.x,d.y,fx.width*d.s,fx.height*d.s);}}
  c.restore();audit.draws[k+':'+index]=(audit.draws[k+':'+index]||0)+1;return {top:d.y+q.bodyBounds[1]*d.s};
 };
 const oldProjectile=T.Projectile.prototype.draw;
 T.Projectile.prototype.draw=function(c,...args){const own=owners.get(this);if(!own)return oldProjectile.call(this,c,...args);const q=M.towers[key(own.b)],im=loaded.get(q.projectile);if(!im){audit.emptyFrames++;return;}
  const progress=Math.max(0,Math.min(1,Math.hypot(this.x-this.launchX,this.y-this.launchY)/own.distance)),s=geometry(own.b,q).s;
  const nativeY=this.batAntiAirBN?this.airDrawYBN():this.kind==='cannon'?(this.renderY??this.y):this.y;
  const originY=this.batAntiAirBN?this.launchY-((({1:37,2:70,3:82})[this.airVisualTierBN]||37)-22):this.launchY;
  const x=this.x+(own.start.x-this.launchX)*(1-progress),y=nativeY+(own.start.y-originY)*(1-progress),angle=Math.atan2(this.target.y-this.y,this.target.x-this.x);
  c.save();c.translate(x,y);if(key(own.b)!=='cannonTower')c.rotate(angle-q.projectileAngle);c.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s);c.restore();audit.projectiles++;
 };
 const oldNet=win.batWaveCandidateBN.drawNetFlight;
 win.batWaveCandidateBN.drawNetFlight=function(c,x,y,size,flight){if(!flight||!covered(flight.source))return oldNet.call(this,c,x,y,size);const q=M.towers.net,d=geometry(flight.source,q),p=Math.max(0,Math.min(1,flight.age/flight.duration)),im=loaded.get(M.netFlights[p<.5?0:1]);const sx=d.x+q.muzzle[0]*d.s,sy=d.y+q.muzzle[1]*d.s;const X=x+(sx-flight.origin.x)*(1-p),Y=y+(sy-flight.origin.y)*(1-p);c.drawImage(im,X-im.width*d.s/2,Y-im.height*d.s/2,im.width*d.s,im.height*d.s);audit.netFlights++;};
 return {audit,manifest:M,loaded,geometry,restore(){art.building=oldBody;T.Projectile.prototype.draw=oldProjectile;win.batWaveCandidateBN.drawNetFlight=oldNet;win.batAirDefenseBN.tick=oldTick;delete win.__towerShotVisual;}};
};
