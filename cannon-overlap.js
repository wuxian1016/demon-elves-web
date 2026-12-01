/* Isolated opt-in: genuine L1 cannon placement bases + independent authored upper poses. */
window.createCannonOverlap=async function({g,clock,manifest:M,load}){
 const bases=await Promise.all(M.base.map(load)),uppers=await Promise.all(M.upper.map(load));const combined=Object.fromEntries(await Promise.all(Object.entries(M.combined||{}).map(async([k,p])=>[k,await load(p)]))),rest=await Promise.all((M.placementOriginal||[]).map(load));let placement,cannon;
 const audit={scope:'L1 cannon only',frames:[],launchOffsets:[],empty:0};
 const supported=b=>b?.type==='cannonTower'&&b.level===1;
 const active=b=>{if(!supported(b))return null;const e=placement?.activeEvent(b);return e&&e.play&&!e.finished?e:null};
 function shotOffset(b){const e=active(b);if(!e)return [0,0];const durations=[50,75,85,55];let i=e.cursor;if(e.seen&&clock.now()-e.frameStart>=durations[i])i++;if(i>3)i=0;const d=M.offsets[i];audit.launchOffsets.push({t:g.supportTime,index:i,offset:d});return d;}
 function paint(c,b,f){if(!supported(b))return false;const i=f.index,j=cannon?.pose(b)||0,base=bases[i],upper=uppers[j],s=f.scale,off=M.offsets[i],dx=b.x-f.anchor[0]*s,dy=b.y+26-f.anchor[1]*s;if(!base||!upper){audit.empty++;return false;}
  const final=combined[i+':'+j]||(j===0?rest[i]:null);c.save();if(final)c.drawImage(final,dx,dy,final.width*s,final.height*s);else{c.drawImage(base,dx,dy,base.width*s,base.height*s);c.drawImage(upper,dx+off[0]*s,dy+off[1]*s,upper.width*s,upper.height*s);}c.restore();
  if(audit.frames.length<5000)audit.frames.push({t:g.supportTime,age:f.age,completing:f.event.finished,base:i,upper:j,foot:[b.x,b.y+26],offset:off,sourceBase:M.base[i],sourceUpper:M.upper[j],combinedSource:M.combined?.[i+':'+j]||null,originalPlacement:j===0});return true;
 }
 return {audit,active,paint,shotOffset,bind(p,c){placement=p;cannon=c}};
};
