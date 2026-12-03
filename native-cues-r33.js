/* r33: restore original stage-two cast/roar cue drawing only; no action/update hooks. */
window.installNativeCuesR33=function({g,T,win,demon2Current}){
 const audit={cues:[],copyBodies:[],safeSlimeHostFrames:0,miniNativeScales:0},nativeKey=win.__wxRuntime?.nativeKey||(value=>value);
 function pixelFrame(ctx,cx,cy,r,color,thick){const x=Math.round(cx-r);const y=Math.round(cy-r);const side=r*2;ctx.fillStyle=nativeKey(color);ctx.fillRect(x,y,side,thick);ctx.fillRect(x,y+side-thick,side,thick);ctx.fillRect(x,y,thick,side);ctx.fillRect(x+side-thick,y,thick,side);}
 const draw=T.Troll.prototype.draw;
 T.Troll.prototype.draw=function(ctx,...args){const out=draw.call(this,ctx,...args);if(this.dead||!this.evolved||this.dragonEvolved)return out;ctx.save();try{ctx.globalAlpha=1;
  if(this.roarAnim>0){const k=1-this.roarAnim/700;pixelFrame(ctx,this.x,this.y,Math.round(this.radius+k*300),`rgba(244, 67, 54, ${(0.8*(1-k)).toFixed(2)})`,5);if(audit.cues.length<12000)audit.cues.push({kind:'roar',time:g.supportTime,left:this.roarAnim,x:this.x,y:this.y});}
  if(this.acting('cast')){const k=1-this.actionAnim/800;pixelFrame(ctx,this.x,this.y,this.radius+8+Math.round(k*46),`rgba(255, 235, 59, ${(0.75*(1-k)).toFixed(2)})`,4);if(audit.cues.length<12000)audit.cues.push({kind:'cast',time:g.supportTime,left:this.actionAnim,x:this.x,y:this.y});}
 }finally{ctx.restore()}return out;};
 // Copy's native purple-raster/effects painter calls woodlandArt.character with
 // a plain Entity/spread object. Reuse exact current stage-two cels there too.
 const art=win.woodlandArt,oldCharacter=art?.character;
 if(art&&demon2Current)art.character=function(c,a,row,...args){
  // Native blitCenter('miniRobot') passes a position-only object and scale .25.
  // v7 discarded that argument, drawing full-size escorts over the ghost caster.
  // Honor only that exact native companion route, without changing actors or timing.
  // Escorts paint on the bare context: the R46 body measure must not treat orbiting escorts as the robot's body.
  if(row===3&&args[0]===.25&&!(a instanceof T.Robot)&&Object.keys(a).every(k=>k==='x'||k==='y')){audit.miniNativeScales++;const e=c.canvas?.getContext?.('2d')||c;e.save();e.translate(a.x,a.y);e.scale(.25,.25);e.translate(-a.x,-a.y);try{return oldCharacter.call(this,e,a,row,...args)}finally{e.restore()}}
  if(row!==2||!a.isGhostCopyBN||!a.evolved||a.dragonEvolved)return oldCharacter.call(this,c,a,row,...args);
  const v=demon2Current.select(a),z=v.z,im=demon2Current.images.get(z.file),M=demon2Current.manifest;
  if(!im)throw Error('Missing predecoded stage-two copy body '+z.file);
  const scale=M.worldBodyHeight/v.q.referenceBodyHeight*z.resolutionScale,ground=[a.x+v.q.centerOffset,a.y+v.q.worldFootOffset];c.save();c.imageSmoothingEnabled=true;c.drawImage(im,ground[0]-z.anchor[0]*scale,ground[1]-z.anchor[1]*scale,im.width*scale,im.height*scale);c.restore();
  if(audit.copyBodies.length<12000)audit.copyBodies.push({direction:v.direction,mode:v.mode,index:v.index,file:z.file});return true;
 };
 // Same legacy forwarding-proxy issue proven in r31 mammoth also occurs in
 // the ground-slime body interceptor. Keep this fix scoped to that native family.
 const host=g.ghostElfAPI?.drawHost;
 if(host)g.ghostElfAPI.drawHost=function(c,h,draw=h.draw){if(!h.waveHound||h.waveStone||h.waveMammothBN||h.waveGriffinBN||h.waveRangedTrollBN||h.waveBat)return host.call(this,c,h,draw);audit.safeSlimeHostFrames++;return host.call(this,c,h,function(t,...args){const local=new Map(),bound=new Map(),facade=new Proxy(t,{get(target,k){if(local.has(k))return local.get(k);const v=Reflect.get(target,k,target);if(typeof v!=='function')return v;if(!bound.has(k))bound.set(k,v.bind(target));return bound.get(k)},set(target,k,v){if(typeof v==='function'){local.set(k,v);return true}return Reflect.set(target,k,v,target)}});return draw.call(this,facade,...args)})};
 return{audit,pixelFrame};
};
