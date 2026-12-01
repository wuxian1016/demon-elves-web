/* Private recovery r2: reviewed GIF-derived full cels. Draw-only hooks. No update, hit, projectile, AI, save or terrain hooks. */
window.installRecoveredMinionsR2=async function({g,win,T,load,manifest:M}){
 const slimeLanding=new WeakMap();
 const images=new Map(),audit={frames:[],missing:0,legacyBodyDraws:0,scope:'GIF-derived candidate; original 216-PNG archive and latest approved size table not recovered'};
 await Promise.all(Object.values(M.roles).flatMap(r=>Object.values(r).flatMap(s=>Object.values(s).flat())).map(async z=>{if(!images.has(z.file))images.set(z.file,await load(z.file))}));
 const facing=(a,attack=false)=>{const side=attack?(a.attackSideways??a.sideways):a.sideways,f=attack?(a.attackFacing??a.facing):a.facing,v=attack?(a.attackFacingV??a.facingV):a.facingV;return side?(f<0?'left':'right'):(v<0?'back':'front')};
 const draw=(c,a,role,state,d,progress=0,{factor=1,y=a.y,foot=M.native[role].foot}={})=>{
  const seq=M.roles[role][state][d],i=Math.min(seq.length-1,Math.max(0,Math.floor(progress*seq.length))),z=seq[i],im=images.get(z.file);if(!im){audit.missing++;throw Error('Required r2 cel missing: '+z.file)}
  // Resolution normalization is fixed per role/view, never per animation frame. No stretch/warp.
  const k=M.native[role].height/M.roles[role].move[d][0].height*factor;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,a.x-z.anchor[0]*k,y+foot*factor-z.anchor[1]*k,im.width*k,im.height*k);c.restore();
  if(audit.frames.length>24000)audit.frames.shift();audit.frames.push({role,state,d,i,file:z.file,x:a.x,y:a.y,foot:[a.x,y+foot*factor],scale:k});return true;
 };
 const attackProgress=a=>Math.min(.999999,Math.max(0,1-a.actionAnim/Math.max(1,a.actionDuration))),movingProgress=(a,stride)=>a.moving?((a.walkDist||0)%stride)/stride:0;
 const art=win.woodlandArt,oldChar=art.character;
 art.character=function(c,a,row,scale=1,...rest){const role=row===2&&a instanceof T.MiniTroll?'mini':row===5&&!a.waveStone?'hound':null;if(!role)return oldChar.call(this,c,a,row,scale,...rest);const attack=a.actionAnim>0,d=facing(a,attack),factor=role==='hound'?scale:scale/.5;return draw(c,a,role,attack?'attack':'move',d,attack?attackProgress(a):movingProgress(a,role==='hound'?60:52),{factor});};
 const range=win.rangedTrollArtBN,oldRanged=range.drawUnit;
 range.drawUnit=function(c,a,pose,frame,f,back){const d=a.sideways?(f<0?'left':'right'):(back||a.facingV<0?'back':'front'),attack=pose==='windup'||pose==='release',progress=attack?(pose==='release'?.999:Math.min(.832,((a.rangedTrollCastBN?.age??frame*100)/300)*5/6)):movingProgress(a,72);return draw(c,a,'ranged',attack?'attack':'move',d,progress)};
 const griffin=win.griffinArtBN;
 griffin.drawUnit=function(c,a,pose,frame,f,back){const d=a.sideways?(f<0?'left':'right'):(back||a.facingV<0?'back':'front'),attack=['aim','dive','attack','grounded'].includes(pose),p=attack?(pose==='aim'||pose==='grounded'?0:Math.min(.999,(frame+1)/4)):pose==='return'?Math.max(0,(2-frame)/4):frame/4;return draw(c,a,'griffin',attack?'attack':'move',d,p,{y:a.y-Math.max(0,a.griffinAltitudeBN||0),foot:M.native.griffin.foot+M.native.griffin.altitude});};
 const bat=win.batWaveCandidateBN;
 bat.draw=function(game,a,c){const t=a.batTimeBN||0,slot=a.batAttackSlotBN,spot=a.target&&!a.target.dead&&Number.isSafeInteger(slot)&&slot>=0&&slot<6?bat.attackSpot(game,a):null,eligible=a.batStateBN==='attack'&&spot&&Math.hypot(a.target.x-a.x,a.target.y-a.y)<=114&&Math.hypot(spot.x-a.x,spot.y-a.y)<=8&&(a.batRootBN||0)<=0,preparing=eligible&&t>=a.batNextHitBN-330,start=preparing?a.batNextHitBN-330:a.batAttackStartBN,age=t-(start??-Infinity),attack=(eligible||a.batGhostStrikingBN===true)&&age>=0&&age<780,carrying=a.batCargoVisualBN&&a.batCargoVisualBN!=='empty',state=attack?'attack':carrying?'carry':'move',d=a.sideways?((a.batFacingBN??a.facing)<0?'left':'right'):(a.batRearBN?'back':'front'),netAge=Math.max(0,(a.batNetVisualDurationBN||(a.batNetVisualBN||0)+480)-(a.batNetVisualBN||0)),drop=a.batGroundedBN?Math.min(27,netAge*.103):0;draw(c,a,'bat',state,d,attack?age/780:(t%780)/780,{y:a.y+drop});bat.drawGroundNet(c,a);};
 // Preserve the native HP/cast/net render outside the body draw. Stone returns before interception.
 const oldHound=T.Hound.prototype.draw;
 T.Hound.prototype.draw=function(c,...args){if(this.waveStone||this.dead)return oldHound.call(this,c,...args);const a=this,role=a.waveMammothBN?'mammoth':a.waveHound&&!a.waveGriffinBN&&!a.waveRangedTrollBN&&!a.waveBat?'slime':null;if(!role)return oldHound.call(this,c,...args);
 const transform=c.getTransform(),oldImage=c.drawImage;let painted=false;const paint=()=>{if(painted)return;painted=true;const intercept=c.drawImage;c.drawImage=oldImage;c.save();c.setTransform(transform);if(role==='mammoth'){const action=a.mammothAttackBN||g.ghostCopyBN?.mammothAttack?.(a),cast=a.mammothCastBN,d=facing(a),p=action?Math.min(.999,action.age/780):a.mammothMovingBN?(a.mammothWalkBN||0)%760/760:0;draw(c,a,role,action?'attack':'move',d,p,{factor:a.waveMonsterEvolutionStageBN===2?1.2:1});if(cast)audit.frames.at(-1).missingAction='petrify-body-specific (same new resting design held; original cast cue retained)';}else{// R67: native locomotion and bite have separate clocks. A stationary unit
 // must not cycle the travel poses or add the travel hop to an active bite.
 const hit=a.actionKind==='bite'&&a.actionAnim>0,hop=(a.slimeHop||0)%900,
 prior=slimeLanding.get(a),now=g.supportTime||0;
 // Finish an already visible native landing, never run a new idle hop.
 // A bite, a wrapped cycle, or a stale off-screen record releases the hold.
 const landing=!hit&&prior?.active&&hop>=585&&hop>=prior.hop&&now-prior.at<=1000,
 travel=!hit&&(a.moving===true||landing),p=hop/585,jump=travel&&p<1?Math.sin(p*Math.PI):0;
 slimeLanding.set(a,{active:travel,hop,at:now});
 draw(c,a,role,hit?'attack':'move',facing(a,hit),hit?attackProgress(a):travel?hop/900:0,{factor:a.slimeVisualScale568(),y:a.y-jump*12});}c.restore();c.drawImage=intercept};
 c.drawImage=function(im,...aa){if(im===g.mammothCandidate?.art.images?.shadow)return oldImage.call(this,im,...aa);paint();};
 try{oldHound.call(a,c,...args);paint()}finally{c.drawImage=oldImage}
 };
 return {audit,images,manifest:M,draw,facing};
};
