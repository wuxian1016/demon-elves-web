/* Exact approved source PNGs; draw-only front/back coverage. Side r2 stays unchanged. */
window.installRecoveredDragonFrontBackR3=async function({g,win,T,load,manifest:M}){
 const images=new Map(),audit={frames:[],missing:0};await Promise.all(Object.values(M.views).flatMap(v=>[...v.move,...v.attack]).map(async z=>images.set(z.file,await load(z.file))));
 const old=T.Troll.prototype.draw,art=win.woodlandArt,oldCharacter=art.character;
 function paint(c,a,renderScale=1,bank=images){const attack=a.actionKind==='attack'&&a.actionAnim>0,side=attack?a.attackSideways:a.sideways;if(!a.dragonEvolved||side)return false;if(a.dead)return true;
 const dir=(attack?a.attackFacingV:a.facingV)<0?'back':'front',v=M.views[dir],state=attack?'attack':a.moving?'move':'idle',seq=attack?v.attack:v.move,index=attack?Math.min(seq.length-1,Math.floor(Math.max(0,1-a.actionAnim/Math.max(1,a.actionDuration))*seq.length)):a.moving?Math.floor((a.dragonWalkPhaseBN??a.walkDist??0)/(48/seq.length))%seq.length:0,z=seq[index],im=bank.get(z.file);if(!im){audit.missing++;throw Error('Dragon front/back source not ready')}
 const scale=v.bodyHeight/z.bodyReferenceHeight*renderScale,foot=[a.x+v.centerOffset*renderScale,a.y+v.footOffset*renderScale];c.save();c.imageSmoothingEnabled=true;if('imageSmoothingQuality'in c)c.imageSmoothingQuality='high';c.drawImage(im,foot[0]-z.anchor[0]*scale,foot[1]-z.anchor[1]*scale,im.width*scale,im.height*scale);c.restore();
 if(audit.frames.length>12000)audit.frames.shift();audit.frames.push({dir,state,index,file:z.file,foot,scale,duration:a.actionDuration,remaining:a.actionAnim,range:a.breathRange});
 return true;
 }
 T.Troll.prototype.draw=function(c,...args){if(paint(c,this))return;return old.call(this,c,...args)};
 // Native relocation/guide poses reuse the same source. Copy has a separate
 // native purple flame layer; keep it on its original painter until body-only cels exist.
 art.character=function(c,a,row,scale=1,...args){if(row===2&&a&&!a.isGhostCopyBN&&paint(c,a,scale))return true;return oldCharacter.call(this,c,a,row,scale,...args)};
 return {images,audit,manifest:M,paint};
};
