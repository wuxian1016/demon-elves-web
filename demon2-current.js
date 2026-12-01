/* r27: independently drawn stage-two cels; visual state reads only. */
window.installDemon2Current=async function({g,T,manifest:M,load}){
 const images=new Map(),audit={frames:[],empty:0,unsupportedRearAttack:0,delegatedNonStage2:0};
 const files=[...new Set(Object.values(M.directions).flatMap(q=>[...q.walk,...q.attack].map(z=>z.file)))];
 await Promise.all(files.map(async f=>images.set(f,await load(f))));
 const old=T.Troll.prototype.draw;
 const select=a=>{const attacking=a.actionKind==='attack'&&a.actionAnim>0,direction=(attacking?a.attackSideways:a.sideways)?((attacking?a.attackFacing:a.facing)<0?'left':'right'):((attacking?a.attackFacingV:a.facingV)<0?'back':'front'),q=M.directions[direction];let mode=attacking?'attack':a.moving?'walk':'rest';
 if(mode==='attack'&&!q.attack.length){audit.unsupportedRearAttack++;mode='rest'}
 const index=mode==='attack'?Math.min(5,Math.max(0,Math.floor((1-a.actionAnim/Math.max(1,a.actionDuration))*6))):mode==='walk'?((Math.floor((a.walkDist||0)/(M.walkCycleWorld/6))%6)+6)%6:0;return{direction,q,mode,index,z:mode==='rest'?q.rest:q[mode][index]};};
 T.Troll.prototype.draw=function(c,...args){if(!this.evolved||this.dragonEvolved){audit.delegatedNonStage2++;return old.call(this,c,...args)}if(this.dead)return;const v=select(this),z=v.z,im=images.get(z.file);if(!im){audit.empty++;throw Error('Missing stage2 predecoded cel '+z.file)}
 const s=M.worldBodyHeight/v.q.referenceBodyHeight*z.resolutionScale,ground=[this.x+v.q.centerOffset,this.y+v.q.worldFootOffset];c.save();c.imageSmoothingEnabled=true;c.drawImage(im,ground[0]-z.anchor[0]*s,ground[1]-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
 if(audit.frames.length<12000)audit.frames.push({t:g.supportTime,direction:v.direction,mode:v.mode,index:v.index,source:z.file,walkDist:this.walkDist,remaining:this.actionAnim,duration:this.actionDuration,action:this.actionKind,world:[this.x,this.y],ground,scale:s,headWorldY:ground[1]-M.worldBodyHeight});
 };return{audit,images,manifest:M,select};
};
