/* v36 local-only: pose recovery from motion-review v11. Native travel determines gait. */
window.installRecoveredWalksV36=async function({win,load,manifest:M}){
 const images=new Map(),audit={draws:0,empty:0,frames:[],source:M.sourceCommit};
 await Promise.all(Object.values(M.roles).flatMap(ds=>Object.values(ds).flat()).map(async z=>images.set(z.file,await load(z.file))));
 const art=win.woodlandArt,prior=art.character;
 art.character=function(c,a,row,...args){
  const role=row===0?'elf':row===1?'worker':null;
  const collecting=a.task?.phase==='collect'&&!a.storageWaiting;
  if(!role||collecting||(row===0&&a.relicElf&&a.relicBladeLevel))return prior.call(this,c,a,row,...args);
  const d=a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front'),seq=M.roles[role][d];
  const i=a.moving?Math.floor(Math.max(0,a.walkDist||0)/16)%seq.length:0,z=seq[i],im=images.get(z.file),s=(role==='elf'?69:52)/z.scaleBodyHeight,foot=role==='elf'?33:24;
  if(!im){audit.empty++;throw Error('Unready v36 walk pose '+z.file)}
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,a.x-z.anchor[0]*s,a.y+foot-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
  audit.draws++;if(audit.frames.length>=3000)audit.frames.shift();audit.frames.push({role,state:a.moving?'move':'idle',direction:d,index:i,file:z.file,foot:[a.x,a.y+foot],scale:s});return true;
 };
 return {audit,images};
};
