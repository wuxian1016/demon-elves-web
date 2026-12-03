/* r18 visual observer only. Native projectile creation, upgrades and damage remain authoritative. */
window.installAaHigher=async function({g,win,T,manifest:M,load}){
 const images=new Map();await Promise.all([...Object.values(M.levels).flatMap(q=>q.frames),...M.effects.map(e=>e.file)].map(async p=>images.set(p,await load(p))));
 const shots=new WeakMap(),owners=new WeakMap(),counts=new WeakMap(),ids=new WeakMap();let next=0;
 const id=b=>{if(!ids.has(b))ids.set(b,++next);return ids.get(b)},now=()=>g.supportTime||0;
 const audit={shots:[],frames:[],empty:0,projectileDraws:0};
 const key=b=>b&&!b.dead&&b.airDefenseKindBN==='antiAir'&&M.levels[Math.min(6,b.level)]?Math.min(6,b.level):null;
 function geom(b,q){const l=win.woodlandArt.buildingLayout(b),fit=Math.min((l.visibleW||l.w)/(q.bounds[2]-q.bounds[0]),(l.visibleH||l.h)/(q.bounds[3]-q.bounds[1])),s=win.buildingVisualScaleR42?.(b,q.bounds,fit)??fit;return {s,x:b.x-q.anchor[0]*s,y:b.y+26-q.anchor[1]*s};}
 const prev=win.__towerShotVisual;win.__towerShotVisual=function(p,b){prev?.(p,b);if(b?.airDefenseKindBN!=='antiAir')return;const count=counts.get(b)||0,side=count%2;counts.set(b,count+1);const level=key(b);if(!level)return;const sh={t:now(),side,level},q=M.levels[level],d=geom(b,q),mu=q.muzzles[side?3:1][side],start=[d.x+mu[0]*d.s,d.y+mu[1]*d.s];shots.set(b,sh);p.aaLevelR79PF2=b.level;owners.set(p,{start,origin:[p.x,p.y-15],distance:Math.max(1,Math.hypot(p.target.x-p.x,p.target.y-p.y))});audit.shots.push({id:id(b),t:now(),level,side,count,nativeLaunch:[p.x,p.y],emitter:start,damage:p.damage,target:[p.target.x,p.target.y]});};
 function paint(c,b){const level=key(b);if(!level||win.__placementVisualActive?.(b))return false;for(const job of g.player?.buildQueueBN||[])if(g.queueGhostCacheBN?.get(job)===b)return false;
 const q=M.levels[level],sh=shots.get(b),age=sh?.level===level?now()-sh.t:Infinity,i=age>=0&&age<100?(sh.side?3:1):age>=0&&age<220?(sh.side?4:2):0,d=geom(b,q),im=images.get(q.frames[i]);if(!im){audit.empty++;throw Error('Missing AA tier cel');}
 c.save();c.save();c.imageSmoothingEnabled=true;if('imageSmoothingQuality' in c)c.imageSmoothingQuality='high';c.drawImage(im,d.x,d.y,im.width*d.s,im.height*d.s);c.restore();
 if(age>=0&&age<90){const ei=age<45?0:1,e=images.get(M.effects[ei].file),mu=q.muzzles[i][sh.side],s=(ei?10.5:17)/e.width;c.translate(d.x+mu[0]*d.s,d.y+mu[1]*d.s);if(ei)c.rotate(-Math.PI/3);c.drawImage(e,-e.width*s/2,-e.height*s/2,e.width*s,e.height*s);}c.restore();
 if(audit.frames.length<12000)audit.frames.push({id:id(b),level,t:now(),index:i,side:sh?.side??null,foot:[b.x,b.y+26],scale:d.s,source:q.frames[i]});return {top:d.y};}
 const art=win.woodlandArt,old=art.building;art.building=function(c,b,...a){return paint(c,b)||old.call(this,c,b,...a)};
 const bd=T.Building.prototype.draw;T.Building.prototype.draw=function(c,t,cached=false,...a){if(!cached&&paint(c,this))return;return bd.call(this,c,t,cached,...a)};
 for(const name of ['draw','ghost'])if(typeof win.batTowerVisualBN?.[name]==='function'){const old=win.batTowerVisualBN[name];win.batTowerVisualBN[name]=function(c,b,...a){return paint(c,b)||old.call(this,c,b,...a)}}
 const pd=T.Projectile.prototype.draw;T.Projectile.prototype.draw=function(c,...a){const o=owners.get(this);if(!o)return pd.call(this,c,...a);const progress=Math.max(0,Math.min(1,Math.hypot(this.x-this.launchX,this.y-this.launchY)/o.distance)),dx=(o.start[0]-o.origin[0])*(1-progress),dy=(o.start[1]-o.origin[1])*(1-progress),y=this.airDrawYBN(),e=images.get(M.effects[2].file),s=9/e.width;audit.projectileDraws++;const px=this.x+dx,py=y+dy,ang=Math.atan2((this.target.y-(this.target.waveGriffinBN?this.target.griffinAltitudeBN:40))-py,this.target.x-px);if(win.aaShellR79PF2?.draw(c,this,px,py,ang,this.aaLevelR79PF2||this.airVisualTierBN||2))return;c.save();c.translate(px,py);c.rotate(ang+Math.PI/6);c.drawImage(e,-e.width*.72*s,-e.height*.5*s,e.width*s,e.height*s);c.restore();};
 return {audit,images,paint,manifest:M};
};
