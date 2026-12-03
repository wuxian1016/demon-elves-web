window.installApprovedNonDefenseR43=async function({win,g,manifest,load}){
  const families=manifest.families,images=new Map(),audit={draws:[],unavailable:0};
  await Promise.all(Object.keys(manifest.files).map(async path=>images.set(path,await load(path))));
  // Color match exchange midtones to the approved building family. Keep the
  // original silhouette, ink, highlights, roof hue and translucent ground.
  const toneAudit=[];
  const smooth=q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q)};
  // R79-PF3: the exchange files now carry the town palette themselves (HQ moss-green roof, warm cream stone,
  // honey wood at the family's brightness), so this midtone lift would only wash them out. Off.
  const exchangeToneLiftR79PF3=false;
  for(const [level,seq] of Object.entries(exchangeToneLiftR79PF3?(families.exchange||{}):{}))if(+level<=3)for(const z of seq){
    const old=images.get(z.path),density=old.width/z.size[0],raster=document.createElement('canvas');
    const w=raster.width=old.width,h=raster.height=old.height,rc=raster.getContext('2d',{willReadFrequently:true});
    rc.imageSmoothingEnabled=false;rc.drawImage(old,0,0);
    const data=rc.getImageData(0,0,w,h),a=data.data,floor=new Int32Array(w).fill(-1);
    for(let y=h-1;y>=0;y--)for(let x=0;x<w;x++)if(floor[x]<0&&a[(y*w+x)*4+3]>=160)floor[x]=y;
    const amplitude={1:24,2:16,3:20}[level];let changed=0;
    for(let y=0;y<h;y++){
      const yy=y/h;if(yy>=.93)break;const ground=smooth((.93-yy)/.066);
      for(let x=0;x<w;x++){
        const i=(y*w+x)*4,r=a[i],g=a[i+1],b=a[i+2];
        if(a[i+3]<234||(yy>=.72&&((g>=r*1.10&&g>=b*1.18)||floor[x]-y<=11)))continue;
        const l=.2126*r+.7152*g+.0722*b,hi=Math.max(r,g,b);
        const lift=amplitude*smooth((l-37)/45)*smooth((229-hi)/71)*ground;
        if(lift<=0)continue;
        const factor=1+lift/Math.max(l,1),rr=Math.round(r*factor),gg=Math.round(g*factor),bb=Math.round(b*factor);
        if(rr===r&&gg===g&&bb===b)continue;a[i]=rr;a[i+1]=gg;a[i+2]=bb;changed++;
      }
    }
    rc.putImageData(data,0,0);images.set(z.path,raster);toneAudit.push({level:+level,path:z.path,source:z.source,density,changed,alphaUnchanged:true});
  }
  function get(key,level,index){
    const z=families[key]?.[level]?.[index];if(!z)return null;
    const im=images.get(z.path);if(!im){audit.unavailable++;throw Error('Approved artwork cel unavailable '+z.path);}
    return {z,im};
  }
  const api={
    paint(c,b,key,level,index,route){
      const q=get(key,level,index);if(!q)return null;
      const {z,im}=q,x=b.x-z.anchor[0],y=b.y+(key==='castle'?55:26)-z.anchor[1];
      c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,x,y,...z.size);c.restore();
      if(audit.draws.length<1800)audit.draws.push({key,level,index,route,source:z.source,path:z.path,x,y,anchor:z.anchor,visible:z.visible,paintScale:z.paintScale});
      return {top:y};
    },
    catalog(c,key,x,y,w,h){
      const q=get(key,1,0);if(!q)return false;
      const {z,im}=q,s=Math.min(w/z.size[0],h/z.size[1]);
      c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,x+(w-z.size[0]*s)*.5,y+h-z.size[1]*s,z.size[0]*s,z.size[1]*s);c.restore();
      return true;
    },
    audit,toneAudit,manifest,images
  };
  win.confirmedNonDefenseArtR43=api;
  return api;
};
