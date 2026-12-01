/* r22 render-only locomotion: native travelled distance, no gameplay writes. */
window.installRelicWalk=async function({g,win,manifest:M,load}){
 const images=new Map(),audit={frames:[],empty:0};await Promise.all(Object.values(M.directions).flat().map(async z=>images.set(z.file,await load(z.file))));
 const art=win.woodlandArt,old=art.character;art.character=function(c,a,row,scale=1,...rest){
  if(row!==0||!a.relicElf||!a.relicBladeLevel||!a.moving||a.actionAnim>0||a.task?.phase==='collect'||a.drivingTank||a.inHouse)return old.call(this,c,a,row,scale,...rest);
  const direction=a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front'),seq=M.directions[direction],j=((Math.floor((a.walkDist||0)/(M.strideWorld/seq.length))%seq.length)+seq.length)%seq.length,z=seq[j],s=M.worldBodyHeight/z.bodyHeight,foot=[a.x,a.y+M.worldFootOffset],im=images.get(z.file);
  if(!im){audit.empty++;throw Error('Missing predecoded relic walk cel '+z.file)}
  c.save();c.imageSmoothingEnabled=true;c.drawImage(im,foot[0]-z.anchor[0]*s,foot[1]-z.anchor[1]*s,im.width*s,im.height*s);c.restore();if(audit.frames.length<10000)audit.frames.push({t:g.supportTime,direction,index:j,walkDist:a.walkDist,world:[a.x,a.y],foot,scale:s,source:z.file});return true;
 };return {audit,images,manifest:M};
};
