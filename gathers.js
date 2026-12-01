window.installGatherVisuals=async function({g,win}){
 const M=await fetch('assets/gather/manifest.json').then(r=>r.json()),sprites={},log={draws:0,collectDraws:0,heldMoveDraws:0,source:'2026-11-28 reference-redrawn clean whole-body cels, not historical recovered originals'};
 for(const[k,views]of Object.entries(M)){sprites[k]={};for(const[v,frames]of Object.entries(views))sprites[k][v]=await Promise.all(frames.map(async z=>({...z,im:await loadSprite('assets/gather/'+z.file)})))}
 const art=win.woodlandArt,base=art.character;
 art.character=function(c,a,row,scale,...rest){
  if(row!==0&&row!==1)return base.call(this,c,a,row,scale,...rest);
  const collecting=a.task?.phase==='collect'&&!a.storageWaiting,worker=row===1;
  if(!collecting&&!worker)return base.call(this,c,a,row,scale,...rest);
  const key=worker?'worker-wood':a.task?.type==='gold'?'elf-gold':'elf-wood',target=collecting?a.task?.target:null,dx=target?target.x-a.x:(a.sideways?a.facing:0),dy=target?target.y-a.y:a.facingV;
  const side=target?Math.abs(dx)>Math.abs(dy)*1.15:!!a.sideways,view=side?'right':dy<0?'back':'front',seq=sprites[key][view];
  // Collection completion is the native timer's wrap to zero; the contact cel follows that wrap.
  const p=Math.max(0,Math.min(.999,(a.collectTimer||0)/(a.collectInterval||600))),j=collecting?(p<.18?2:p<.40?3:p<.63?0:1):0,z=seq[j],k=(worker?52:69)/seq[0].size[1],foot=worker?24:33;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.translate(a.x,a.y+foot);if(side&&dx<0)c.scale(-1,1);c.drawImage(z.im,-z.anchor[0]*k,-z.anchor[1]*k,z.size[0]*k,z.size[1]*k);c.restore();log.draws++;if(collecting)log.collectDraws++;else if(a.moving)log.heldMoveDraws++;return true;
 };
 return {log};
};
