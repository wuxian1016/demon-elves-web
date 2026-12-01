/* R65: render-only native copy hook. No actor, attack, target, save or update writes. */
window.prepareCopyDragonR65=function(modules){
 const key='art163/ghost/ghost-copy.js',original=modules[key];
 const before=original.toString(),needle='paintPurple(c,b);';
 if(before.split(needle).length!==2)throw Error('R65 copy renderer signature changed');
 const after=before.replace(needle,'if(!win.woodlandArt?.copyDragonBodyR65?.(c,b))paintPurple(c,b);');
 modules[key]=Function('return ('+after+')')();
 return {module:key,renderCallsReplaced:1,original};
};
window.installCopyDragonR65=async function({win,side,frontback}){
 const audit={frames:[],suppressedLegacyFlames:0,legacyOtherFlames:0,prepared:[],missing:0};
 const banks={side:new Map(),frontback:new Map()},handled=new WeakSet();
 // This is exactly the native copy identity palette, not a new body recolour.
 // It applies once to the approved composite: body keeps native purple identity;
 // the formerly orange breath uses that same existing purple semantic. Alpha is exact.
 const purple=(d)=>{for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=.3*d[i]+.55*d[i+1]+.15*d[i+2];if(l<16)continue;d[i]=14+l*.82;d[i+1]=8+l*.45;d[i+2]=27+l*.96;}};
 for(const [name,adapter] of [['side',side],['frontback',frontback]])for(const [file,im] of adapter.images){
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const q=c.getContext('2d',{willReadFrequently:true});if(!q)throw Error('R65 copy image canvas unavailable');
  q.drawImage(im,0,0);const p=q.getImageData(0,0,c.width,c.height),old=new Uint8ClampedArray(p.data);purple(p.data);
  let alphaChanges=0;for(let i=3;i<old.length;i+=4)if(p.data[i]!==old[i])alphaChanges++;
  if(alphaChanges)throw Error('R65 copy alpha changed');q.putImageData(p,0,0);banks[name].set(file,c);
  audit.prepared.push({file,width:c.width,height:c.height,alphaChanges});
 }
 const art=win.woodlandArt,oldFlame=art.copyDragonFlame;
 art.copyDragonBodyR65=function(c,a){
  handled.delete(a);if(!a?.dragonEvolved||!a.isGhostCopyBN)return false;
  const attack=a.actionKind==='attack'&&a.actionAnim>0,isSide=attack?a.attackSideways:a.sideways;
  const adapter=isSide?side:frontback,bank=isSide?banks.side:banks.frontback;
  if(!adapter.paint(c,a,1,bank)){audit.missing++;throw Error('R65 copy pose unavailable')}
  handled.add(a);if(audit.frames.length>12000)audit.frames.shift();audit.frames.push({...adapter.audit.frames.at(-1),copy:true});return true;
 };
 art.copyDragonFlame=function(c,a,...args){
  if(a?.dragonEvolved&&handled.has(a)){audit.suppressedLegacyFlames++;return;}
  audit.legacyOtherFlames++;return oldFlame?.call(this,c,a,...args);
 };
 return {audit,banks,purple};
};
