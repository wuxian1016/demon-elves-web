/* Local-only placement art candidate. Simulation state is read-only; the original request runs exactly once. */
window.installPlacementVisuals=async function({g,win,T,clock,manifest:M,scale,load,holdKey=null,cannonComposite=null}){
 const art=win.woodlandArt,refs=Object.fromEntries(scale.map(x=>[x.key,x])),images=new Map(),events=new WeakMap(),finishing=new Map();
 const audit={scope:'isolated new level-one art candidate',accepted:[],rejected:0,draws:{},frames:[],lateSkipped:0,interruptedByNativeShot:[],unsupported:[],errors:[]};
 const key=b=>b.airDefenseKindBN==='antiAir'?'anti':b.airDefenseKindBN==='net'?'net':b.type;
 const buildKey=k=>k==='antiAirTowerBN'?'anti':k==='netTowerBN'?'net':k;
 const now=()=>clock.now(),ready=k=>M[k].cels.every(c=>images.has(c.file));
 await Promise.all(Object.values(M).map(async q=>{const c=q.cels[0];images.set(c.file,await load(c.file));}));
 const decodeJobs=new Map();audit.selectedDecode=[];
 function extras(k){if(!M[k])return Promise.resolve();if(decodeJobs.has(k))return decodeJobs.get(k);
  const task=Promise.all(M[k].cels.slice(1).map(async c=>{if(!images.has(c.file))images.set(c.file,await load(c.file));})).catch(e=>{audit.errors.push({key:k,error:String(e)});decodeJobs.delete(k);});decodeJobs.set(k,task);return task;
 }
 // Keep optional poses off the blocking entry path. Limit background decode groups;
 // a real selected catalogue entry immediately starts its own exact three poses.
 const queue=Object.keys(M).filter(k=>k!==holdKey);
 const pending=Promise.all(Array.from({length:2},async()=>{for(;;){const k=queue.shift();if(!k)return;await extras(k);}}));
 const select=g.startBuildFromCatalog;
 g.startBuildFromCatalog=function(type,...args){const result=select.call(this,type,...args);if(result&&this.placement){const k=buildKey(this.placement.type);if(M[k]){audit.selectedDecode.push({key:k,at:now(),ready:ready(k)});if(k!==holdKey)void extras(k);}}return result;};
 const request=g.requestPlayerBuild506;
 g.requestPlayerBuild506=function(...args){
  const before=new Set(this.player?.buildQueueBN||[]),result=request.apply(this,args);
  if(result!==true){audit.rejected++;return result;}
  for(const job of this.player?.buildQueueBN||[]){if(before.has(job)||job.type!=='build')continue;const k=buildKey(job.buildType);if(!M[k])continue;
   const supported=k!=='wall'||(job.wallAxisAB||this.wallOrientationAB?.requested(job.spot.x,job.spot.y))!=='v';
   const e={key:k,start:now(),cursor:0,frameStart:null,seen:false,finished:false,play:supported&&ready(k),supported};events.set(job,e);finishing.set(k+':'+job.spot.x+':'+job.spot.y,e);
   audit.accepted.push({key:k,at:e.start,x:job.spot.x,y:job.spot.y,play:e.play,ready:ready(k),axis:job.wallAxisAB||null});
   if(!ready(k))audit.lateSkipped++;if(!supported&&!audit.unsupported.includes('wall:v'))audit.unsupported.push('wall:v');
  }return result;
 };
 function activeEvent(b){const k=key(b),q=M[k];if(!q||(b.level||1)!==1)return null;
  for(const job of g.player?.buildQueueBN||[])if(g.queueGhostCacheBN?.get(job)===b)return events.get(job)||null;
  const id=k+':'+b.x+':'+b.y,e=finishing.get(id);if(!e)return null;
  // Only the already-started visual may finish on the native completed building.
  if(e.finished||!e.play||!e.seen||now()-e.start>q.cels.reduce((n,z)=>n+z.ms,0)+200){finishing.delete(id);return null;}
  return e;
 }
 win.__placementVisualActive=b=>!!activeEvent(b);
 win.__placementVisualEndForShot=b=>{const e=activeEvent(b);if(!e||e.finished)return false;
  // A native attack never waits for placement art. Unmatched combined poses remain explicitly unsupported.
  e.finished=true;audit.interruptedByNativeShot.push({key:key(b),age:now()-e.start,lastPlacementCel:e.cursor,world:[b.x,b.y]});return true;
 };
 function paint(c,b){const k=key(b),q=M[k];if(!q||(b.level||1)!==1)return false;if(k==='wall'&&g.wallOrientationAB?.axis(b)==='v')return false;
  let event=activeEvent(b);
  let i=0,age=event?now()-event.start:Infinity;
  if(event?.play&&age>=0&&!event.finished){
   // Do not start a stale/offscreen bounce. Once visible, never skip an authored cel after a render stall.
   if(!event.seen&&age>=q.cels.reduce((n,z)=>n+z.ms,0))event.finished=true;
   else {if(event.frameStart===null)event.frameStart=event.start;
    if(event.seen&&now()-event.frameStart>=q.cels[event.cursor].ms){const previousDuration=q.cels[event.cursor].ms;event.cursor++;event.frameStart=k==='cannonTower'&&cannonComposite?event.frameStart+previousDuration:now();if(event.cursor>=q.cels.length)event.finished=true;}
    if(!event.finished){i=event.cursor;event.seen=true;}
   }
  }
  const z=q.cels[i],im=images.get(z.file);if(!im)throw Error('Missing preloaded rest pose '+k);
  // One scale for the entire authored sequence, and the same supplied foot anchor in every frame.
  const box=q.restBounds,r=refs[k],s=Math.min(r.w/(box[2]-box[0]),r.h/(box[3]-box[1]));
  const composed=k==='cannonTower'&&event&&event.play&&cannonComposite?.paint(c,b,{index:i,age,event,scale:s,anchor:z.anchor});
  const wall=k==='wall'&&win.approvedWallArtR43?.paint(c,b,{index:i,feedback:!!(event?.play&&!event.finished),route:event?.play&&!event.finished?'placement-feedback':g.placement?'placement-preview':'rest'});
  if(!composed&&!wall&&!win.confirmedNonDefenseArtR43?.paint(c,b,k,1,i,event?.play&&!event.finished?'placement-feedback':g.placement?'placement-preview':'rest')){c.save();c.imageSmoothingEnabled=true;c.drawImage(im,b.x-z.anchor[0]*s,b.y+26-z.anchor[1]*s,im.width*s,im.height*s);c.restore();}
  audit.draws[k]=(audit.draws[k]||0)+1;
  if(event&&audit.frames.length<10000)audit.frames.push({key:k,age,index:i,ready:ready(k),play:event.play,world:[b.x,b.y+26],anchor:z.anchor,scale:s,file:z.file});
  return wall||{top:b.y+26-z.anchor[1]*s};
 }
 const old=art.building;art.building=function(c,b,...a){return paint(c,b)||old.call(this,c,b,...a)};
 const draw=T.Building.prototype.draw;T.Building.prototype.draw=function(c,t,cached=false){if(this.dead)return;if(!cached&&paint(c,this))return;return draw.call(this,c,t,cached)};
 const special=win.batTowerVisualBN;for(const name of ['ghost','draw'])if(typeof special?.[name]==='function'){const prev=special[name];special[name]=function(c,b,...a){return paint(c,b)||prev.call(this,c,b,...a)}}
 const thumb=art.catalogThumbnailBN;art.catalogThumbnailBN=function(c,type,x,y,w,h,...a){const k=buildKey(type),q=M[k];if(!q)return thumb?.call(this,c,type,x,y,w,h,...a);if((k==='wall'&&win.approvedWallArtR43?.catalog(c,x,y,w,h))||win.confirmedNonDefenseArtR43?.catalog(c,k,x,y,w,h))return true;const im=images.get(q.cels[0].file),b=q.restBounds,s=Math.min(w/(b[2]-b[0]),h/(b[3]-b[1]));c.save();c.imageSmoothingEnabled=true;c.drawImage(im,x+(w-(b[2]-b[0])*s)/2-b[0]*s,y+h-b[3]*s,im.width*s,im.height*s);c.restore();return true};
 // The native defense catalogue calls its special icon route, not woodlandArt.
 if(typeof special?.iconFit==='function'){const previous=special.iconFit;special.iconFit=function(c,b,box){const type=b?.airDefenseKindBN==='antiAir'?'antiAirTowerBN':b?.airDefenseKindBN==='net'?'netTowerBN':null;if(type&&(b.level||1)===1&&art.catalogThumbnailBN(c,type,box.x,box.y,box.width,box.height))return true;return previous.call(this,c,b,box);};}

 return {audit,pending,ready,images,paint,activeEvent,releaseHeld:()=>holdKey?extras(holdKey):Promise.resolve()};
};
