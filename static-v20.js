/* Isolated static art replacement. No gameplay or upgrade hook. */
window.installStaticV20=async function({g,win,T,manifest,landmarks={},load}){
 const art=win.woodlandArt,images=new Map(),lastByEntity=new WeakMap(),audit={draws:{},frames:[],errors:[]};
 await Promise.all([...Object.values(manifest).flat().filter(z=>z.level>1),...Object.values(landmarks)].map(async z=>images.set(z.file,await load(z.file))));
 const key=b=>b.airDefenseKindBN==='antiAir'?'anti':b.airDefenseKindBN==='net'?'net':b.type;
 function paint(c,b){const k=key(b),rows=manifest[k],lv=b.level||1;
  if(lv===1||!rows)return false;if(k==='wall'&&g.wallOrientationAB?.axis(b)==='v')return false;const designLevel=k==='wall'?Math.min(13,lv):['altar','watchtower','net'].includes(k)?Math.min(6,lv):lv;const z=rows.find(z=>z.level===designLevel);if(!z)return false;
  const wall=k==='wall'&&win.approvedWallArtR43?.paint(c,b,{route:'upgraded-body'});if(wall)return wall;const approved=win.confirmedNonDefenseArtR43?.paint(c,b,k,designLevel,0,'upgraded-body');if(approved)return approved;const im=images.get(z.file);if(!im)throw Error('Unready static family '+k+':'+lv);
  const l=art.buildingLayout(b),w=l.visibleW||l.w,h=l.visibleH||l.h,box=z.bounds,fit=Math.min(w/(box[2]-box[0]),h/(box[3]-box[1])),s=win.buildingVisualScaleR42?.(b,box,fit)??fit;
  c.save();c.imageSmoothingEnabled=true;c.drawImage(im,b.x-z.anchor[0]*s,b.y+26-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
  const id=k+':'+lv;audit.draws[id]=(audit.draws[id]||0)+1;const entry={key:k,level:lv,designLevel,file:z.file,world:[b.x,b.y+26],scale:s,bounds:[(box[0]-z.anchor[0])*s,(box[1]-z.anchor[1])*s,(box[2]-z.anchor[0])*s,(box[3]-z.anchor[1])*s],nativeEnvelope:[w,h]};lastByEntity.set(b,entry);if(audit.frames.length>=3000)audit.frames.shift();audit.frames.push(entry);
  return {top:b.y+26+(box[1]-z.anchor[1])*s};
 }
 const old=art.building;art.building=function(c,b,...args){return paint(c,b)||old.call(this,c,b,...args)};
 const draw=T.Building.prototype.draw;T.Building.prototype.draw=function(c,t,cached=false){if(this.dead)return;if(!cached&&paint(c,this))return;return draw.call(this,c,t,cached)};
 const oldCastle=art.demonBase;if(landmarks.castle)art.demonBase=function(c,b,...args){
  const z=landmarks.castle,im=images.get(z.file),box=z.bounds,w=280+((b.level||1)-1)*16,s=w/(box[2]-box[0]);
  c.save();c.imageSmoothingEnabled=true;c.drawImage(im,b.x-z.anchor[0]*s,b.y+55-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
  const entry={key:'castle',level:b.level,design:'map-landmark',file:z.file,world:[b.x,b.y+55],scale:s,bounds:box.map((v,i)=>(v-z.anchor[i%2])*s),nativeEnvelope:[w,null]};lastByEntity.set(b,entry);audit.draws.castle=(audit.draws.castle||0)+1;
  return {top:b.y+55+(box[1]-z.anchor[1])*s};
 };
 return {paint,audit,images,last:b=>lastByEntity.get(b)};
};
