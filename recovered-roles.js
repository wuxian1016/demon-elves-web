/* Local restoration adapter. Draw-source/anchor selection only; original events authoritative. */
window.installRecoveredRoles=async function({g,win,T,load,robotManifest:R,demonManifest:M,approved}){
 const images=new Map(),audit={robotFiles:[],demon:[],empty:0};
 await Promise.all([...Object.values(R.walk).flat(),...Object.values(M.directions).flatMap(s=>Object.values(s).flat())].map(async z=>images.set(z.file,await load(z.file))));
 for(const[d,seq]of Object.entries(R.walk)){approved.manifest.robotWalk[d]=seq;for(const z of seq){approved.images.set(z.file,images.get(z.file));audit.robotFiles.push(z.file);approved.prepareSide?.(z.file)}}
 const art=win.woodlandArt,old=art.character;
 art.character=function(c,a,row,...rest){if(row!==2||!(a instanceof T.Troll)||a.evolved||a.dragonEvolved)return old.call(this,c,a,row,...rest);
 const attack=a.actionKind==='attack'&&a.actionAnim>0,side=attack?a.attackSideways:a.sideways,f=attack?a.attackFacing:a.facing,fv=attack?(a.attackFacingV??a.facingV):a.facingV,d=side?(f<0?'left':'right'):(fv<0?'back':'front'),state=attack?'attack':'move',seq=M.directions[d][state],i=attack?Math.min(seq.length-1,Math.floor(Math.max(0,1-a.actionAnim/Math.max(1,a.actionDuration))*seq.length)):a.moving?Math.floor((a.walkDist||0)/26)%seq.length:0,z=seq[i],im=images.get(z.file),s=M.height/z.scaleBodyHeight;
 if(!im){audit.empty++;throw Error('Required recovered pose unavailable')}
 c.save();c.drawImage(im,a.x-z.anchor[0]*s,a.y+M.foot-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
 if(audit.demon.length>=2000)audit.demon.shift();audit.demon.push({direction:d,state:attack?'attack':a.moving?'move':'idle',i,file:z.file,foot:[a.x,a.y+M.foot],scale:s});return true;
 };
 return {audit,images};
};
