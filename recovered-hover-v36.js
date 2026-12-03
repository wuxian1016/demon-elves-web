/* Complete recovered hover poses. Native state/time only. */
window.installRecoveredHoverV36=async function({g,win,load,manifest:M}){
 const images=new Map(),audit={frames:[],empty:0};await Promise.all(Object.values(M.roles).flatMap(ds=>Object.values(ds).flat()).map(async z=>images.set(z.file,await load(z.file))));
 const crisp=new Map();
 function prefilter(im){
  const dst=document.createElement('canvas');dst.width=im.width;dst.height=im.height;
  const c=dst.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);
  const data=c.getImageData(0,0,im.width,im.height),d=data.data,o=new Uint8ClampedArray(d),w=im.width,h=im.height;
  const y=i=>o[i]*.2126+o[i+1]*.7152+o[i+2]*.0722;
  for(let j=1;j<h-1;j++)for(let x=1;x<w-1;x++){
    const i=4*(j*w+x),l=i-4,r=i+4,u=i-4*w,b=i+4*w;
    if(o[i+3]!==255||o[l+3]!==255||o[r+3]!==255||o[u+3]!==255||o[b+3]!==255)continue;
    const lum=y(i),v=Math.max(-17,Math.min(17,.36*(lum-(y(l)+y(r)+y(u)+y(b))/4)));
    if(Math.abs(v)<1.5)continue;d[i]=o[i]+v;d[i+1]=o[i+1]+v;d[i+2]=o[i+2]+v;
  }
  c.putImageData(data,0,0);return dst;
 }
 for(const seq of Object.values(M.roles.ghostmech))for(const z of seq)if(!crisp.has(z.file))crisp.set(z.file,prefilter(images.get(z.file)));
 function paint(c,a,role,lift=12,motion=0){const d=a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front'),seq=M.roles[role][d],i=Math.floor(Math.max(0,motion||g.supportTime||0)/145)%seq.length,z=seq[i],raw=images.get(z.file),s=(role==='ghostmech'?94:62)/z.scaleBodyHeight,foot=role==='ghostmech'?10:8-lift;let im=raw;if(raw&&role==='ghostmech'){if(!crisp.has(z.file))crisp.set(z.file,prefilter(raw));im=crisp.get(z.file);}
 if(!im){audit.empty++;throw Error('Unready hover '+z.file)}c.save();if(role==='ghostmech'){c.imageSmoothingEnabled=true;if('imageSmoothingQuality'in c)c.imageSmoothingQuality='high';}c.drawImage(im,a.x-z.anchor[0]*s,a.y+foot-z.anchor[1]*s,im.width*s,im.height*s);c.restore();if(audit.frames.length>=3000)audit.frames.shift();audit.frames.push({role,d,index:i,state:a.moving?'move-hover':'idle-hover',file:z.file,foot:[a.x,a.y+foot],scale:s});return true;}
 const gd=win.ghostDirectionalBN,oldElf=gd.drawElf,oldMech=gd.drawMech;
 gd.drawElf=function(c,a,lift,motion,...args){if(a.actionAnim>0)return oldElf.call(this,c,a,lift,motion,...args);return paint(c,a,'ghostelf',lift,motion)};
 gd.drawMech=function(c,a,...args){if(!a.ghostMechBN||a.actionAnim>0||g.ghostCopyBN?.busy(a)||a.ghostRelocateCastBN>0||a.flameTimer>0)return oldMech.call(this,c,a,...args);return paint(c,a,'ghostmech')};
 return {audit,images,crisp};
};
