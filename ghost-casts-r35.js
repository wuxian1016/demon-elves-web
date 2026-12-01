/* Draw-only body substitution; native action timers, skill effects and gameplay stay authoritative. */
window.installGhostCastsR35=async function({g,win,manifest:M,load}){
 const images=new Map(),audit={frames:[],origins:[],missing:0},last=new WeakMap();await Promise.all(Object.values(M.directions).flatMap(q=>q.frames).map(async z=>images.set(z.file,await load(z.file))));
 const direction=a=>{const aim=win.ghostDirectionalBN?.weapon(a)??-1;return aim>=0?['front','right','back','left'][aim]:a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front')};
 function select(a){if(!a?.ghostMechBN||a.dead)return null;let mode,index,remaining;if(g.ghostCopyBN?.busy(a)){remaining=g.ghostCopyBN.read().form;const u=1-remaining/720;index=u<.20||u>.86?0:u<.34||u>.76?1:2;mode='copy'}else if(g.ghostRelocateBN?.castPose(a)){remaining=a.ghostRelocateCastBN;index=g.ghostRelocateBN.castPose(a);mode='relocate'}else if(a.flameTimer>0){remaining=a.flameTimer;index=3;mode='flame'}else return null;const d=direction(a),q=M.directions[d];return{mode,index,remaining,d,q,z:q.frames[index]};}
 // Use the rest pose body height as the common scale of all authored cast cels per view.
 const scale=v=>94/(v.q.frames[0].bbox[3]-v.q.frames[0].bbox[1]);
 const groundY=(a,v)=>a.y+10+(v.z.anchor[1]-v.z.bbox[3])*scale(v);
 function paint(c,a,v){const im=images.get(v.z.file);if(!im){audit.missing++;throw Error('Missing predecoded ghost cast '+v.z.file)}const s=scale(v),ground=[a.x,groundY(a,v)];c.save();c.imageSmoothingEnabled=true;if('imageSmoothingQuality'in c)c.imageSmoothingQuality='high';c.drawImage(im,ground[0]-v.z.anchor[0]*s,ground[1]-v.z.anchor[1]*s,im.width*s,im.height*s);c.restore();const chest=v.z.chest?[ground[0]+(v.z.chest[0]-v.z.anchor[0])*s,ground[1]+(v.z.chest[1]-v.z.anchor[1])*s]:[a.x,a.y-36];last.set(a,{chest});audit.frames.push({time:g.supportTime,mode:v.mode,direction:v.d,index:v.index,remaining:v.remaining,file:v.z.file,ground,chest,scale:s});return true;}
 for(const api of [g.ghostCopyBN,g.ghostRelocateBN]){const old=api.drawCaster;api.drawCaster=function(c,a,...args){const v=select(a);if(v&&((api===g.ghostCopyBN&&v.mode==='copy')||(api===g.ghostRelocateBN&&v.mode==='relocate')))return paint(c,a,v);return old.call(this,c,a,...args)}}
 const gd=win.ghostDirectionalBN,old=gd.drawMech;gd.drawMech=function(c,a,...args){const v=select(a);return v?paint(c,a,v):old.call(this,c,a,...args)};
 // Retarget only the native copy ray's visual source to the painted chest. Record/origin,
 // target and native bezier/color/opacity timing remain untouched. No new effect is drawn.
 const draw=g.ghostCopyBN.draw;g.ghostCopyBN.draw=function(c,...args){const record=g.ghostCopyBN.read(),actor=g.tanks.find(a=>g.ghostCopyBN.busy(a)),v=actor&&select(actor),ss=v?scale(v):0,ch=v?(v.z.chest?[actor.x+(v.z.chest[0]-v.z.anchor[0])*ss,groundY(actor,v)+(v.z.chest[1]-v.z.anchor[1])*ss]:[actor.x,actor.y-36]):null;if(!(record?.form>0)||!ch)return draw.call(this,c,...args);const sx=record.originX,sy=record.originY,dx=ch[0]-sx,dy=ch[1]-sy,p=1-record.form/720,clamp=v=>Math.max(0,Math.min(1,v)),u=clamp(p/.33),reach=u*u*(3-2*u),move=c.moveTo,bez=c.bezierCurveTo,arc=c.arc;let ray=false,count=0;
 c.moveTo=function(x,y){ray=Math.abs(x-sx)<1e-6&&Math.abs(y-sy)<1e-6;if(ray){count++;return move.call(c,x+dx,y+dy)}return move.call(c,x,y)};
 c.bezierCurveTo=function(x1,y1,x2,y2,x,y){if(ray){ray=false;return bez.call(c,x1+dx*(1-.24*reach),y1+dy*(1-.24*reach),x2+dx*(1-.72*reach),y2+dy*(1-.72*reach),x+dx*(1-reach),y+dy*(1-reach))}return bez.call(c,x1,y1,x2,y2,x,y)};
 c.arc=function(x,y,...a){return arc.call(c,x===sx&&y===sy?x+dx:x,x===sx&&y===sy?y+dy:y,...a)};
 try{return draw.call(this,c,...args)}finally{c.moveTo=move;c.bezierCurveTo=bez;c.arc=arc;audit.origins.push({time:g.supportTime,native:[sx,sy],visual:ch,remaining:record.form,rays:count})}};
 return{images,audit,select,manifest:M};
};
