window.installRoleVisuals=async function({g,win,T}){
 const [manifest,cal,elf]=await Promise.all(['verified-roles.json','role-calibration.json','elf-stand.json'].map(f=>fetch(f).then(r=>r.json()))),rows={},log={oldReplacedCalls:0,frames:0,heldPoseFrames:0,missing:new Set()};
 for(const[k,m]of Object.entries(manifest))rows[k]=await Promise.all(m.views.map(v=>Promise.all(v.map(async z=>({...z,im:await loadSprite('assets/roles/verified/'+z.file)})))));
 const elves=await Promise.all(elf.map(async z=>({...z,im:await loadSprite(z.file)})));
 const gatherManifest=await fetch('assets/gather/manifest.json').then(r=>r.json()),gather={};
 for(const[k,views]of Object.entries(gatherManifest)){gather[k]={};for(const[v,cels]of Object.entries(views))gather[k][v]=await Promise.all(cels.map(async z=>({...z,im:await loadSprite('assets/gather/'+z.file)})));}
 const art=win.woodlandArt,originalCharacter=art.character;
 art.character=function(c,a,row,scale=1,...rest){
  if(row!==0&&row!==1)return originalCharacter.call(this,c,a,row,scale,...rest);
  const collecting=a.task?.phase==='collect'&&!a.storageWaiting,kind=row===1?'worker-wood':a.task?.type==='gold'?'elf-gold':'elf-wood';
  const target=collecting?a.task?.target:null,dx=target?target.x-a.x:0,dy=target?target.y-a.y:0;
  const side=target?Math.abs(dx)>Math.abs(dy):a.sideways,flip=side&&(target?dx<0:a.facing<0),view=side?'right':(target?dy<0:a.facingV<0)?'back':'front';
  const p=Math.min(.999,(a.collectTimer||0)/Math.max(1,a.collectInterval||450));
  // A visual phase read only: no harvest call, no timing reset. Impact sits at the native timer boundary.
  const j=collecting?(p<.16?3:p<.4?0:p<.78?1:2):0;
  if(collecting||row===1){const seq=gather[kind][view],z=seq[j],baseHeight=row===1?52:69,k=baseHeight/seq[0].size[1],foot=row===1?24:33;c.save();c.translate(a.x,a.y+foot);if(flip)c.scale(-1,1);c.drawImage(z.im,-z.anchor[0]*k,-z.anchor[1]*k,z.size[0]*k,z.size[1]*k);c.restore();log.frames++;if(a.moving)log.heldPoseFrames++;return true;}
  const v=side?2:view==='back'?1:0,z=elves[v],k=69/z.h;c.save();c.translate(a.x,a.y+33);if(flip)c.scale(-1,1);c.drawImage(z.im,-z.anchor[0]*k,-z.anchor[1]*k,z.w*k,z.h*k);c.restore();log.frames++;if(a.moving||a.actionAnim>0)log.heldPoseFrames++;return true;
 };
 const old=T.Troll.prototype.draw,last=new WeakMap();
 T.Troll.prototype.draw=function(c,...args){const a=this,key=a.dragonEvolved?'dragon':a.evolved?'demon2':null;if(!key)return old.call(a,c,...args);if(a.dead)return;if(key==='dragon')art.dragonGaitFrame(a,win.game?.homeAnimationTime485*1000||0,48);
 const atk=a.actionAnim>0&&a.actionKind==='attack',v=atk?(a.attackSideways?(a.attackFacing<0?2:3):(a.attackFacingV<0?1:0)):(a.sideways?(a.facing<0?2:3):(a.facingV<0?1:0)),j=atk?Math.min(5,Math.floor((1-a.actionAnim/a.actionDuration)*6)):0;
 let pick=rows[key][v]?.[j];if(pick)last.set(a,{pick,v});else{log.missing.add(key+':direction:'+v);const h=last.get(a)||{pick:rows[key][0][0],v:0};pick=h.pick;}
 const z=pick,base=cal[key][v],k=base.height/(rows[key][v]?.[0]||rows[key][0][0]).bodyHeight*(key==='dragon'?.65:.85);c.drawImage(z.im,a.x+base.centerOffset-z.anchor[0]*k,a.y+base.footOffset-z.anchor[1]*k,z.width*k,z.height*k);log.frames++;if(a.moving)log.heldPoseFrames++;
 };
 return {log,coverage:'elf and worker three-view four-cel gather rebuilt from approved references, left mirrored by explicit user authorization; idle and walk hold new ready poses; dragon four-view attack; demon2 front/back/left attack; other roles not yet converted'};
};
