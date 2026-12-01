/* Isolated v21 source-art adapter. Observe original relic action only. */
window.installElfAttackV21=async function({g,win,manifest:M,load,clock}){
 const images=new Map(),last=new WeakMap(),audit={revision:M.revision,frames:[],draws:{},oldCoveredCalls:0,empty:0,heldReady:0,heldMove:0,scope:'relic blade attack four directions; idle same source; walking remains an explicit missing animation'};
 await Promise.all(Object.values(M.directions).map(async seq=>{const z=seq[0];images.set(z.file,await load(z.file));}));
 // First ready pose is compulsory. Late action assets keep that same new pose.
 const pending=Promise.all(Object.values(M.directions).flat().filter(z=>!images.has(z.file)).map(async z=>images.set(z.file,await load(z.file))));
 const art=win.woodlandArt,old=art.character;
 art.character=function(c,a,row,scale=1,...rest){
  if(row!==0||!a.relicElf||!a.relicBladeLevel||a.task?.phase==='collect')return old.call(this,c,a,row,scale,...rest);
  const attacking=a.actionKind==='relicAttack'&&a.actionAnim>0,side=attacking?a.relicAttackSideways:a.sideways,face=attacking?a.relicAttackFacing:a.facing,faceV=attacking?a.relicAttackFacingV:a.facingV;
  const direction=side?(face<0?'left':'right'):(faceV<0?'back':'front'),seq=M.directions[direction],j=attacking?Math.min(5,Math.floor(Math.max(0,1-a.actionAnim/Math.max(1,a.actionDuration))*6)):0;
  let z=seq[j],held=false,s=94/seq[0].bodyHeight;if(!images.has(z.file)){held=true;audit.heldReady++;const prior=last.get(a);z=prior?.z||seq[0];s=prior?.s||s;}else last.set(a,{z,s});
  const im=images.get(z.file);if(!im){audit.empty++;throw Error('No ready v21 relic elf pose');}
  // Preserve candidate's approved-board reconstructed 94-world-pixel body and foot y+33.
  const foot=[a.x,a.y+33];c.save();c.imageSmoothingEnabled=true;c.drawImage(im,foot[0]-z.anchor[0]*s,foot[1]-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
  const state=attacking?'attack':a.moving?'move-held':'idle';if(state==='move-held')audit.heldMove++;
  const key=direction+':'+state+':'+j;audit.draws[key]=(audit.draws[key]||0)+1;if(audit.frames.length>=4000)audit.frames.shift();audit.frames.push({t:clock.now(),direction,state,j,file:z.file,held,ready:images.has(z.file),world:[a.x,a.y],foot,scale:s,remaining:a.actionAnim,duration:a.actionDuration,cooldown:a.relicAttackCd});return true;
 };
 return {audit,images,pending,manifest:M};
};
