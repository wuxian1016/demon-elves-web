/* Isolated L1 observer: authored upper mechanisms, unchanged approved lower tower. */
window.installCannonL1=async function({g,win,T,manifest:M,scale,load,placementComposite=null}){
 const images=await Promise.all(M.frames.map(load)),art=win.woodlandArt,r=scale.find(q=>q.key==='cannonTower'),s=Math.min(r.w/(M.bounds[2]-M.bounds[0]),r.h/(M.bounds[3]-M.bounds[1]));
 const shots=new WeakMap(),owners=new WeakMap(),audit={scope:'L1 cannon only; native projectile callback',shots:[],frames:[],counts:{},projectiles:0,empty:0,oldCovered:0};
 const now=()=>g.supportTime||0,covered=b=>b?.type==='cannonTower'&&b.level===1&&!b.dead,geometry=b=>({x:b.x-M.anchor[0]*s,y:b.y+26-M.anchor[1]*s});
 const priorShot=win.__towerShotVisual;win.__towerShotVisual=function(p,b){priorShot?.(p,b);if(!covered(b))return;if(!placementComposite?.active(b))win.__placementVisualEndForShot?.(b);const t=now(),d=geometry(b),offset=placementComposite?.shotOffset(b)||[0,0],mu=[M.muzzles[2][0]+offset[0],M.muzzles[2][1]+offset[1]];shots.set(b,{t,target:p.target});owners.set(p,{start:[d.x+mu[0]*s,d.y+mu[1]*s],distance:Math.max(1,Math.hypot(p.target.x-p.x,p.target.y-p.y))});audit.shots.push({t,world:[b.x,b.y],nativeLaunch:[p.x,p.y],muzzle:[d.x+mu[0]*s,d.y+mu[1]*s],damage:p.damage,target:[p.target.x,p.target.y]});};
 function paint(c,b){if(win.__placementVisualActive?.(b))return false;if(!covered(b))return false;for(const job of g.player?.buildQueueBN||[])if(g.queueGhostCacheBN?.get(job)===b)return false;const sh=shots.get(b),age=sh?now()-sh.t:Infinity;let i=0;
  if(age>=0&&age<90)i=2;else if(age<200)i=3;else if(age<330)i=4;
  else if(sh&&b.attackCd>0&&b.attackCd<=100&&!sh.target.dead&&Math.hypot(sh.target.x-b.x,sh.target.y-b.y)<=b.range)i=1;
  const d=geometry(b),im=images[i];if(!im){audit.empty++;throw Error('Unready L1 cannon cel');}c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,d.x,d.y,im.width*s,im.height*s);c.restore();audit.counts[i]=(audit.counts[i]||0)+1;if(audit.frames.length<5000)audit.frames.push({t:now(),age:Number.isFinite(age)?age:null,index:i,foot:[b.x,b.y+26],mount:[d.x+M.mount[0]*s,d.y+M.mount[1]*s],muzzle:[d.x+M.muzzles[i][0]*s,d.y+M.muzzles[i][1]*s],source:M.frames[i]});return {top:d.y+M.bounds[1]*s};
 }
 const old=art.building;art.building=function(c,b,...a){return paint(c,b)||old.call(this,c,b,...a)};
 const draw=T.Building.prototype.draw;T.Building.prototype.draw=function(c,t,cached=false){if(!cached&&paint(c,this))return;return draw.call(this,c,t,cached)};
 const projectile=T.Projectile.prototype.draw;T.Projectile.prototype.draw=function(c,...a){const o=owners.get(this);if(!o)return projectile.call(this,c,...a);const progress=Math.max(0,Math.min(1,Math.hypot(this.x-this.launchX,this.y-this.launchY)/o.distance));c.save();c.translate((o.start[0]-this.launchX)*(1-progress),(o.start[1]-this.launchY)*(1-progress));const result=projectile.call(this,c,...a);c.restore();audit.projectiles++;return result;};
 return {audit,paint,images,scale:s,pose(b){const sh=shots.get(b),age=sh?now()-sh.t:Infinity;return age>=0&&age<90?2:age<200?3:age<330?4:0;}};
};
