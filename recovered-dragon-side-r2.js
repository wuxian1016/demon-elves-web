/* Approved same-side pose reuse. Complete transparent drawings only; native attack/flight remains authoritative. */
window.installRecoveredDragonSideR2=async function({g,win,T,load,manifest:M}){
/* Pixel-domain white matte removal at render/import; artwork itself is not overwritten. */
const limits=Object.freeze([]);/* R79-PF2: flame/matte edges are cleaned offline in the cels themselves */
const boxes=Object.freeze([[208,232],[299,229],[365,226],[368,225],[320,225],[208,230]]);
function unmatteSideFlame(frame,w,h,data){
 const [ew,eh]=boxes[frame]||[];
 if (w!==ew||h!==eh||data.length!==4*w*h) throw new Error('Unexpected side dragon paint source');
 const maxX=limits[frame]; if (!maxX)return 0;
 const orig=new Uint8ClampedArray(data);
 const index=(x,y)=>4*(y*w+x);
 const rgba=(x,y)=>orig.slice(index(x,y),index(x,y)+4);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
 let n=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<maxX;x++){
  const i=index(x,y),[r,g,b,a]=rgba(x,y);
  if(a<8||Math.min(r,g,b)<175||Math.max(r,g,b)-Math.min(r,g,b)>78)continue;
  // Only a narrow transparent exterior boundary, never broad near-white flame interiors.
  let boundary=false;
  for(const [dx,dy] of dirs)if(orig[index(x+dx,y+dy)+3]<100){boundary=true;break}
  if(!boundary)continue;
  let color=null,best=Infinity;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
   const xx=x+dx,yy=y+dy;
   if(xx<=0||xx>=maxX||yy<=0||yy>=h-1||(!dx&&!dy))continue;
   const [sr,sg,sb,sa]=rgba(xx,yy),contrast=sr-sb;
   if(sa<190||contrast<100||sr<150||sg<35||sr<sg)continue;
   const dist=dx*dx+dy*dy, score=dist+(255-sa)/64;
   if(score<best){best=score;color=[sr,sg,sb]}
  }
  if(!color){
   if(Math.min(r,g,b)>=222&&Math.max(r,g,b)-Math.min(r,g,b)<=38){data[i+3]=0;n++}
   continue;
  }
  const c=[r,g,b],wet=color.map(v=>255-v);
  let dot=0,den=0;
  for(let ch=0;ch<3;ch++){dot+=wet[ch]*(255-c[ch]);den+=wet[ch]*wet[ch]}
  const opacity=Math.max(0,Math.min(1,dot/Math.max(1,den)));
  const xFade=Math.min(1,(maxX-x)/5);
  for(let ch=0;ch<3;ch++)data[i+ch]=Math.round(c[ch]+(color[ch]-c[ch])*xFade);
  data[i+3]=Math.round(a*((1-xFade)+xFade*opacity));
  n++;
 }
 return n;
}
 const images=new Map(),audit={frames:[],missing:0,matteFallback:0};
 const contourById=new Map(M.attack.map((z,i)=>[z.file,i]));
 await Promise.all([...M.move,...M.attack].map(async z=>{
  const im=await load(z.file),i=contourById.get(z.file);
  if(i===undefined||!limits[i]){images.set(z.file,im);return;}
  try{const c=document.createElement('canvas');
  c.width=im.width;c.height=im.height;
  const q=c.getContext('2d',{willReadFrequently:true});
  if(!q)throw Error('Dragon flame canvas unavailable');
  q.drawImage(im,0,0);const data=q.getImageData(0,0,c.width,c.height);
  unmatteSideFlame(i,c.width,c.height,data.data);
  q.putImageData(data,0,0);images.set(z.file,c);
  }catch(_){audit.matteFallback++;images.set(z.file,im);}
 }));

 const old=T.Troll.prototype.draw,art=win.woodlandArt,oldCharacter=art.character;
 function paint(c,a,renderScale=1,bank=images){const attack=a.actionKind==='attack'&&a.actionAnim>0,side=attack?a.attackSideways:a.sideways;if(!a.dragonEvolved||!side)return false;if(a.dead)return true;
 const dir=(attack?a.attackFacing:a.facing)<0?'left':'right',seq=attack?M.attack:M.move,index=attack?Math.min(seq.length-1,Math.floor(Math.max(0,1-a.actionAnim/Math.max(1,a.actionDuration))*seq.length)):a.moving?Math.floor((a.dragonWalkPhaseBN??a.walkDist??0)/(48/seq.length))%seq.length:0,z=seq[index],im=bank.get(z.file);if(!im){audit.missing++;throw Error('Dragon source not ready')}
 const scale=M.bodyHeight/seq[0].height*renderScale,foot=[a.x+(dir==='left'?3.5:-4.5)*renderScale,a.y+37*renderScale],flip=attack?dir==='right':dir==='left';c.save();c.imageSmoothingEnabled=true;if('imageSmoothingQuality'in c)c.imageSmoothingQuality='high';c.translate(...foot);if(flip)c.scale(-1,1);c.drawImage(im,-z.anchor[0]*scale,-z.anchor[1]*scale,im.width*scale,im.height*scale);c.restore();
 if(audit.frames.length>12000)audit.frames.shift();audit.frames.push({dir,state:attack?'attack':a.moving?'move':'idle',index,file:z.file,foot,scale,extent:[im.width*scale,im.height*scale],duration:a.actionDuration,remaining:a.actionAnim,range:a.breathRange});
 return true;
 }
 T.Troll.prototype.draw=function(c,...args){if(paint(c,this))return;return old.call(this,c,...args)};
 // Native relocation/guide poses reuse the same source. Copy has a separate
 // native purple flame layer; keep it on its original painter until body-only cels exist.
 art.character=function(c,a,row,scale=1,...args){if(row===2&&a&&!a.isGhostCopyBN&&paint(c,a,scale))return true;return oldCharacter.call(this,c,a,row,scale,...args)};
 return {images,audit,manifest:M,paint};
};
