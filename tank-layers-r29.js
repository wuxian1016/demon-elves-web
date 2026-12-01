/* Independent approved tank hull travel and aimed turret; read-only visual selectors. */
window.installTankLayersR29=async function({g,T,win,load,manifest:M}){
 const images=new Map(),audit={frames:[],launches:[],empty:0};await Promise.all([...new Set(Object.values(M.directions).flatMap(q=>[...q.hulls,...q.turrets]))].map(async f=>images.set(f,await load(f))));
 const dir=d=>({up:'back',down:'front',left:'left',right:'right'}[String(d).toLowerCase()]);
 // The legacy mirrored Turn pose temporarily makes hullDir() report a vertical
 // heading. The four authored hull banks do not use that transition.
 const hullFor=a=>typeof a.sideways==='boolean'?(a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front')):dir(a.hullDir());
 // Native update renews a turretAim object every tick with a live target. It
 // intentionally retains the old object outside combat; do not let that stale
 // aim make free driving look backwards. This observes, never clears, state.
 const aimActive=new WeakMap(),update=T.Tank.prototype.update;
 if(typeof update==='function')T.Tank.prototype.update=function(...args){
  const previous=this.turretAim,result=update.apply(this,args);
  aimActive.set(this,!!this.turretAim&&this.turretAim!==previous);
  return result;
 };
 const select=a=>{const hull=hullFor(a),firing=a.actionKind==='fire'&&a.actionAnim>0,aim=!firing&&a.moving&&aimActive.get(a)===false?hull:(dir(a.turretDir())||hull),h=M.directions[hull],t=M.directions[aim],rolling=a.moving?((Math.floor((a.walkDist||0)/(M.walkCycleWorld/6))%6)+6)%6+1:0,fire=firing?Math.min(5,Math.max(0,Math.floor((1-Math.min(M.fireVisualMs,a.actionAnim)/M.fireVisualMs)*6)))+1:0;return{hull,aim,h,t,rolling,fire,hullFile:h.hulls[rolling],turretFile:t.turrets[fire]}};
 const geometry=(a,z,scale=1)=>{const hs=z.h.worldBodyHeight/z.h.bodyHeight*scale,ts=z.t.worldBodyHeight/z.t.bodyHeight*scale,foot=[a.x,a.y+M.worldFootOffset*scale],mount=z.h.mount.map((v,i)=>foot[i]+(v-z.h.anchor[i])*hs);return{hs,ts,foot,mount}};
 const art=win.woodlandArt,old=art.character;art.character=function(c,a,row,scale=1,...args){if(row!==4)return old.call(this,c,a,row,scale,...args);const z=select(a),v=geometry(a,z,scale);c.save();c.imageSmoothingEnabled=true;for(const[file,s,anchor,point]of[[z.hullFile,v.hs,z.h.anchor,v.foot],[z.turretFile,v.ts,z.t.mount,v.mount]]){const im=images.get(file);if(!im){audit.empty++;throw Error('Unready tank layer '+file)}c.drawImage(im,point[0]-anchor[0]*s,point[1]-anchor[1]*s,im.width*s,im.height*s)}c.restore();if(audit.frames.length<16000)audit.frames.push({t:g.supportTime,hull:z.hull,aim:z.aim,rolling:z.rolling,fire:z.fire,hullFile:z.hullFile,turretFile:z.turretFile,world:[a.x,a.y],foot:v.foot,mount:v.mount,walkDist:a.walkDist,remaining:a.actionAnim});return true};
 const launch=T.Tank.prototype.launchShell;T.Tank.prototype.launchShell=function(target){const first=g.projectiles.length,result=launch.call(this,target);for(const p of g.projectiles.slice(first)){if(p.kind!=='tankShell')continue;const z=select(this);z.aim=dir(p.dir);z.t=M.directions[z.aim];const v=geometry(this,z,1+this.visualLevel*.012),mouth=z.t.sourceFireMouth.map((n,i)=>v.mount[i]+(n-z.t.mount[i])*v.ts),nativeOrigin=[p.x,p.y],offset=mouth.map((n,i)=>n-nativeOrigin[i]),distance=Math.hypot(p.tx-p.x,p.ty-p.y),point=(xx,yy)=>{const k=distance?Math.min(1,Math.hypot(p.tx-xx,p.ty-yy)/distance):0;return[xx+offset[0]*k,yy+offset[1]*k]},snap=n=>Math.round(n/3)*3;
 p.draw=function(c){for(let i=this.trail.length-1;i>=0;i--){const q=point(this.trail[i].x,this.trail[i].y),size=3*(i<2?2:1);c.fillStyle=i<2?'#FF9800':'#FFCC80';c.fillRect(snap(q[0]-size/2),snap(q[1]-size/2),size,size)}const q=point(this.x,this.y),r=this.radius;c.fillStyle='#212121';c.fillRect(snap(q[0]-r-3),snap(q[1]-r-3),r*2+6,r*2+6);c.fillStyle='#FF6D00';c.fillRect(snap(q[0]-r),snap(q[1]-r),r*2,r*2);c.fillStyle='#FFF59D';c.fillRect(snap(q[0]-3),snap(q[1]-3),6,6)};
 audit.launches.push({t:g.supportTime,hull:z.hull,aim:z.aim,target:[p.tx,p.ty],nativeOrigin,paintedMouth:mouth,mount:v.mount,visualOffset:offset,visualStart:point(p.x,p.y),visualEnd:point(p.tx,p.ty),nativeDamageUnchanged:true});}return result};return{audit,images,manifest:M,select,geometry};
};
