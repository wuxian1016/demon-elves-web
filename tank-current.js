/* r23: predecoded independently painted tank cels; original movement/action state only. */
window.installTankCurrent=async function({g,T,win,manifest:M,load,supersededBody=false}){
 const images=new Map(),audit={frames:[],launches:[],empty:0,offAxis:0};
 if(!supersededBody)await Promise.all([...new Set(Object.values(M.directions).flatMap(q=>[q.rest,...q.rolling,...q.fire]))].map(async f=>images.set(f,await load(f))));
 const facing=a=>a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front');
 const aim=a=>({up:'back',down:'front',left:'left',right:'right'}[a.turretDir?.()]||facing(a));
 const select=a=>{const direction=facing(a),q=M.directions[direction],fire=a.actionKind==='fire'&&a.actionAnim>0,mode=fire?'fire':a.moving?'rolling':'rest',index=fire?Math.min(5,Math.max(0,Math.floor((1-Math.min(M.fireVisualMs,a.actionAnim)/M.fireVisualMs)*6))):mode==='rolling'?((Math.floor((a.walkDist||0)/(M.walkCycleWorld/6))%6)+6)%6:0;return{direction,q,mode,index,file:mode==='rest'?q.rest:q[mode][index]}};
 const art=win.woodlandArt,old=art.character;
 art.character=function(c,a,row,scale=1,...args){
  if(row!==4)return old.call(this,c,a,row,scale,...args);
  const z=select(a),im=images.get(z.file),s=z.q.worldBodyHeight/z.q.bodyHeight*scale,foot=[a.x,a.y+M.worldFootOffset*scale];
  if(!im){audit.empty++;throw Error('Missing predecoded tank cel '+z.file)}
  c.save();c.imageSmoothingEnabled=true;c.drawImage(im,foot[0]-z.q.anchor[0]*s,foot[1]-z.q.anchor[1]*s,im.width*s,im.height*s);c.restore();
  const offAxis=z.mode==='fire'&&aim(a)!==z.direction;if(offAxis)audit.offAxis++;
  if(audit.frames.length<12000)audit.frames.push({t:g.supportTime,direction:z.direction,aim:aim(a),mode:z.mode,index:z.index,source:z.file,walkDist:a.walkDist,remaining:a.actionAnim,world:[a.x,a.y],foot,scale:s,offAxis});return true;
 };
 // Observe actual native launch only. No coordinate/target/lifetime/damage writes.
 const launch=T.Tank.prototype.launchShell;
 T.Tank.prototype.launchShell=function(target){const start=g.projectiles.length,result=launch.call(this,target);for(const p of g.projectiles.slice(start)){if(p.kind!=='tankShell')continue;const direction=facing(this),aimDirection=({up:'back',down:'front'}[p.dir]||p.dir),q=M.directions[direction],scale=1+this.visualLevel*.012,s=q.worldBodyHeight/q.bodyHeight*scale,baseMouth={front:[333,290],back:[320,126],left:[147,246],right:[489,258]}[direction],sourceMouth=baseMouth.map((v,i)=>q.anchor[i]+(v-q.anchor[i])*q.fireSourceResolutionScale),mouth=[this.x+(sourceMouth[0]-q.anchor[0])*s,this.y+M.worldFootOffset*scale+(sourceMouth[1]-q.anchor[1])*s],aligned=direction===aimDirection,nativeOrigin=[p.x,p.y],distance=Math.hypot(p.tx-p.x,p.ty-p.y),offset=[mouth[0]-p.x,mouth[1]-p.y];
 if(aligned){const point=(xx,yy)=>{const k=distance?Math.min(1,Math.hypot(p.tx-xx,p.ty-yy)/distance):0;return[xx+offset[0]*k,yy+offset[1]*k]},snap=v=>Math.round(v/3)*3;p.draw=function(c){for(let i=this.trail.length-1;i>=0;i--){const v=point(this.trail[i].x,this.trail[i].y),size=3*(i<2?2:1);c.fillStyle=i<2?'#FF9800':'#FFCC80';c.fillRect(snap(v[0]-size/2),snap(v[1]-size/2),size,size)}const v=point(this.x,this.y),r=this.radius;c.fillStyle='#212121';c.fillRect(snap(v[0]-r-3),snap(v[1]-r-3),r*2+6,r*2+6);c.fillStyle='#FF6D00';c.fillRect(snap(v[0]-r),snap(v[1]-r),r*2,r*2);c.fillStyle='#FFF59D';c.fillRect(snap(v[0]-3),snap(v[1]-3),6,6)}}
 audit.launches.push({t:g.supportTime,hull:direction,aim:aimDirection,nativeOrigin,target:[p.tx,p.ty],paintedMouth:mouth,sourceMouth,visualOffset:aligned?offset:null,aligned,visualOnly:true});}return result};
 return {audit,images,manifest:M,select,supersededBody};
};
