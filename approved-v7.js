/* Isolated visual adapter. Only draw observers; no movement, AI, cooldown, hit or save writes. */
window.installApprovedV7=async function({g,win,T,buildings}){
 const M=await(await fetch('approved-v7.json')).json(),art=win.woodlandArt,images=new Map(),last=new WeakMap(),stoneMotion=new WeakMap();
 const all=new Set();for(const k of ['golem','robotWalk','robotAttack','ghostAttack'])for(const seq of Object.values(M[k]))for(const z of seq)all.add(z.file);for(const seq of Object.values(M.flags))seq.forEach(p=>all.add(p));
 await Promise.all([...all].map(async p=>images.set(p,await loadSprite(p))));
 const audit={revision:M.revision,loaded:images.size,draws:{},oldCoveredCalls:0,emptyFrames:0,held:{},frames:[],markers:0,flags:0,missingFlagLevels:[],errors:[]};
 const facing=a=>a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front');
 function ready(a,seq,i){const z=seq?.[i];if(z&&images.has(z.file)){last.set(a,z);return z}audit.held.loading=(audit.held.loading||0)+1;const old=last.get(a);if(old)return old;throw Error('No preloaded approved pose');}
 function paint(c,a,kind,d,seq,i,height,foot,state){const z=ready(a,seq,i),im=images.get(z.file),s=height/seq[0].height;c.save();c.drawImage(im,a.x-z.anchor[0]*s,a.y+foot-z.anchor[1]*s,im.width*s,im.height*s);c.restore();const key=kind+':'+d+':'+state;audit.draws[key]=(audit.draws[key]||0)+1;if(audit.frames.length>=1800)audit.frames.splice(0,600);audit.frames.push({t:g.supportTime,kind,d,state,file:z.file,ready:true,anchor:[a.x,a.y+foot],scale:s});return true;}
 const HEIGHT=94, STOCK_FOOT=47, GHOST_FOOT=10, tunedSide=new Map();
 const stockLaserHeight={front:216,back:216,left:218,right:221},ghostLaserHeight={front:216,back:208,left:226,right:227};
 const ghostLaserBottom={front:220,back:220,left:234,right:234};
 function drawClear(c){c.imageSmoothingEnabled=true;if('imageSmoothingQuality'in c)c.imageSmoothingQuality='high';}
 function transformImage(im,mode,reference=null,direction=null){/* R79-PF2: colour samples and seeds use fully opaque pixels only (identical to before for 1-bit cels; browser-independent for anti-aliased ones) */
   let palette=null;
   if(mode==='metal'&&reference){
     const rc=document.createElement('canvas');rc.width=reference.width;rc.height=reference.height;const rx=rc.getContext('2d',{willReadFrequently:true});rx.drawImage(reference,0,0);const rd=rx.getImageData(0,0,rc.width,rc.height).data;
     palette=Array.from({length:16},()=>({rg:0,gb:0,n:0}));
     for(let j=0;j<rd.length;j+=4){const r=rd[j],g=rd[j+1],b=rd[j+2],y=.2126*r+.7152*g+.0722*b;if(rd[j+3]<255||y<60||r<g||g<b||r-b>38||((r-b)/Math.max(1,y))>.22)continue;const q=palette[Math.min(15,Math.floor(y/16))];q.rg+=r-g;q.gb+=g-b;q.n++;}
     palette=palette.map(q=>q.n?{rg:q.rg/q.n,gb:q.gb/q.n,n:q.n}:null);
     for(let j=0;j<16;j++)if(!palette[j]){let k=0;while(k<16&&!palette[Math.max(0,j-k)]&&!palette[Math.min(15,j+k)])k++;palette[j]=palette[Math.max(0,j-k)]||palette[Math.min(15,j+k)]||{rg:14,gb:26,n:0};}
     audit.robotMetalPalette=palette;
   }
   const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
   const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);
   const image=c.getImageData(0,0,im.width,im.height), d=image.data;
   // Preserve complete orange identity pieces, including their darker painted
   // edges, using per-cel color seeds constrained to the head/chest locations.
   const orangeBoxes=[];
   if(mode==='metal'&&(direction==='left'||direction==='right'))for(const region of [[0,0,im.width,Math.ceil(im.height*.4)],direction==='left'?[0,Math.floor(im.height*.4),Math.ceil(im.width*.48),Math.ceil(im.height*.72)]:[Math.floor(im.width*.52),Math.floor(im.height*.4),im.width,Math.ceil(im.height*.72)]]){
    let l=im.width,t=im.height,r=-1,b=-1;
    for(let y=region[1];y<region[3];y++)for(let x=region[0];x<region[2];x++){const j=(y*im.width+x)*4;if(d[j+3]===255&&d[j]>170&&d[j]-d[j+1]>45&&d[j+1]-d[j+2]>70){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}}
    if(r>=l)orangeBoxes.push([l-2,t-2,r+2,b+2]);
   }
   for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
    const r=d[i],g=d[i+1],b=d[i+2];
    if(mode==='locked'){const y=.86*(.2126*r+.7152*g+.0722*b);d[i]=.80*r+.20*y;d[i+1]=.80*g+.20*y;d[i+2]=.80*b+.20*y;continue;}
    if(!palette)continue;const px=(i/4)%im.width,py=Math.floor(i/4/im.width);if(orangeBoxes.some(([l,t,r,b])=>px>=l&&px<=r&&py>=t&&py<=b))continue;
    // Match only beige metal to this facing's approved rest. Preserve black ink,
    // orange lamp/chest pieces, cyan emission, alpha and all sprite geometry.
    const y=.2126*r+.7152*g+.0722*b,rg=r-g,gb=g-b;
    if(y<60||rg<0||gb<0||rg>=100||gb>=65||(y>135&&(r-b)/Math.max(1,r)>.5))continue;
    const mask=Math.min(1,(y-60)/15);
    const u=Math.max(0,Math.min(15,y/16-.5)),lo=Math.floor(u),hi=Math.min(15,lo+1),t=u-lo;
    const dr=palette[lo].rg*(1-t)+palette[hi].rg*t,db=palette[lo].gb*(1-t)+palette[hi].gb*t;
    const ng=y-.2126*dr+.0722*db,nr=ng+dr,nb=ng-db;
    d[i]=r+(nr-r)*mask;d[i+1]=g+(ng-g)*mask;d[i+2]=b+(nb-b)*mask;
   }
   c.putImageData(image,0,0);return canvas;
 }
 const lockedGhost=transformImage(images.get(M.ghostAttack.front[0].file),'locked');
 function prepareSide(p){const im=images.get(p),d=Object.keys(M.robotWalk).find(d=>M.robotWalk[d].some(z=>z.file===p));if(im&&d&&!tunedSide.has(p))tunedSide.set(p,transformImage(im,'metal',images.get(M.robotAttack[d][0].file),d));}
 for(const seq of Object.values(M.robotWalk))for(const z of seq)prepareSide(z.file);
 art.robotModelPreviewR42=function(c,ghost,locked,cx,bottom,height){
   const z=(ghost?M.ghostAttack:M.robotAttack).front[0],im=ghost&&locked?lockedGhost:images.get(z.file);
   if(!im)return false;
   const s=height/(ghost?ghostLaserHeight.front:stockLaserHeight.front),foot=ghost?ghostLaserBottom.front:z.anchor[1];
   c.save();drawClear(c);c.drawImage(im,cx-z.anchor[0]*s,bottom-foot*s,im.width*s,im.height*s);c.restore();return true;
 };
 const oldChar=art.character;
 function robot(c,a,ghost=false){
  let d=facing(a);const aim=win.ghostDirectionalBN?.weapon(a)??-1;if(aim>=0)d=['front','right','back','left'][aim];
  const attack=a.actionAnim>0&&a.actionKind!=='relicGuard',casting=ghost&&(g.ghostCopyBN?.busy(a)||a.ghostRelocateCastBN>0),walking=a.moving&&!attack&&!casting;
  const group=ghost?M.ghostAttack:M.robotAttack;let seq=group[d],i=0,state=attack?'attack':casting?'cast-held':walking?'move-held':'idle';
  if(attack)i=Math.min(seq.length-1,Math.floor(Math.max(0,1-a.actionAnim/Math.max(1,a.actionDuration))*seq.length));
  else if(!ghost&&walking&&M.robotWalk[d]){seq=M.robotWalk[d];i=Math.floor((a.walkDist||0)/26)%seq.length;state='walk';}
  if(state.endsWith('held'))audit.held[(ghost?'ghost:':'robot:')+state]=(audit.held[(ghost?'ghost:':'robot:')+state]||0)+1;
  const z=ready(a,seq,i);let im=images.get(z.file);
  if(!ghost&&state==='walk'&&(d==='left'||d==='right')){
   prepareSide(z.file);im=tunedSide.get(z.file);
  }
  const ref=ghost?ghostLaserHeight[d]:state==='walk'?seq[0].height:stockLaserHeight[d], s=HEIGHT/ref;
  const footY=a.y+(ghost?GHOST_FOOT:STOCK_FOOT),base=ghost?ghostLaserBottom[d]:z.anchor[1];
  c.save();drawClear(c);c.drawImage(im,a.x-z.anchor[0]*s,footY-base*s,im.width*s,im.height*s);c.restore();
  const kind=ghost?'ghost':'robot',key=kind+':'+d+':'+state;audit.draws[key]=(audit.draws[key]||0)+1;
  if(audit.frames.length>=1800)audit.frames.splice(0,600);audit.frames.push({t:g.supportTime,kind,d,state,file:z.file,ready:true,anchor:[a.x,footY],scale:s,bodyHeight:HEIGHT});
  return true;
 }
 art.character=function(c,a,row,...rest){if(row===3)return robot(c,a,a.ghostMechBN===true);return oldChar.call(this,c,a,row,...rest)};
 // Ghost special-body paths precede woodlandArt.character in native Robot.draw.
 const gd=win.ghostDirectionalBN,gdOld=gd?.drawMech;if(gd)gd.drawMech=function(c,a,...rest){if(a.ghostMechBN)return robot(c,a,true);return gdOld?.call(this,c,a,...rest)};
 for(const [api,active] of [[g.ghostCopyBN,a=>g.ghostCopyBN.busy(a)],[g.ghostRelocateBN,a=>!!g.ghostRelocateBN.castPose(a)]])if(api?.drawCaster){const old=api.drawCaster;api.drawCaster=function(c,a,...rest){if(a?.ghostMechBN&&active(a))return robot(c,a,true);return old.call(this,c,a,...rest)}}
 const oldHound=T.Hound.prototype.draw;
 T.Hound.prototype.draw=function(c,...rest){if(!this.waveStone)return oldHound.call(this,c,...rest);if(this.dead)return;const time=g.supportTime||0;let motion=stoneMotion.get(this);if(!motion)motion={x:this.x,y:this.y,until:-1,d:facing(this)};const dx=this.x-motion.x,dy=this.y-motion.y;if(Math.hypot(dx,dy)>.001&&!this.stoneAction){motion.d=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'back':'front');motion.until=time+80;}motion.x=this.x;motion.y=this.y;stoneMotion.set(this,motion);let d=motion.until>=time?motion.d:facing(this);const state=this.stoneAction?'action-held':this.stoneWalking||motion.until>=time?'walk':'idle',seq=M.golem[d];let i=0;if(state==='walk'){let t=(this.stoneWalkElapsed||0)%1580;for(i=0;i<seq.length-1&&t>=seq[i].duration;i++)t-=seq[i].duration;}
  if(state==='action-held')audit.held['golem:action']=(audit.held['golem:action']||0)+1;
  c.save();c.fillStyle='rgba(24,31,20,.13)';c.beginPath();c.ellipse(this.x,this.y+8,31,8,0,0,Math.PI*2);c.fill();c.restore();paint(c,this,'golem',d,seq,i,123,11,state);
  if(g.ghostElfAPI?.host!==this){c.fillStyle='#15231b';c.fillRect(this.x-31,this.y-131,62,7);c.fillStyle='#65d981';c.fillRect(this.x-30,this.y-130,60*Math.max(0,this.hp/this.maxHp),5);}
 };
 // Always neutral material. Only original flag cloth or a solid top-right marker changes online.
 const oldBuilding=art.building,isOnline=()=>g.networkMode===true||g.onlineMode===true||g.networkAuthorityPhases627===true||win.networkDefenseModeBN?.()===true;
 art.building=function(c,b,...rest){let result=oldBuilding.call(this,c,b,...rest);if(!isOnline())return result;const seat=Number.isInteger(b.ownerSlot)?b.ownerSlot+1:0;if(seat<0||seat>=M.colors.length||b.type==='castle')return result;
 const k=b.airDefenseKindBN==='antiAir'?'anti':b.airDefenseKindBN==='net'?'net':b.type,lv=Math.min(buildings.imgs[k]?.length||1,Math.max(1,b.level||1)),im=buildings.imgs[k]?.[lv-1];if(!im)return result;const box=buildings.dimensions(b,k,im),x=b.x-box.w/2,y=b.y+box.drop-box.h;
 if(k==='house'){const p=M.flags[String(lv)]?.[seat];if(p){c.drawImage(images.get(p),x,y,box.w,box.h);audit.flags++;}else if(!audit.missingFlagLevels.includes(lv))audit.missingFlagLevels.push(lv);return result;}
 const h=Math.min(box.w,box.h)*.23,w=h*.75;c.save();c.globalAlpha=1;c.fillStyle=M.colors[seat];c.fillRect(x+box.w*.795-w/2,y+box.h*.303-h/2,w,h);c.restore();audit.markers++;return result;
 };
 return{audit,manifest:M,images,prepareSide,tunedSide};
};
