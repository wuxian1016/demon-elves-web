/* Read-only selection observer. Fixed approved v20 body + independent approved support effects. */
window.installSupportV20=async function({g,win,T,manifest:M,scale,load}){
 const images=new Map(),events=new WeakMap();await Promise.all(Object.values(M.layers).flatMap(l=>l.files).map(async p=>images.set(p,await load(p))));
 const refs=Object.fromEntries(scale.map(z=>[z.key,z])),audit={scope:M.scope,triggers:[],frames:[],counts:{},empty:0},now=()=>g.supportTime||0;let selected=g.selectedBuilding;
 const entry=b=>!b||b.dead?null:b.level===1?M.buildings[b.type]:M.tiers?.[b.type]?.[Math.min(b.level,M.visualCaps?.[b.type]||b.level)];
 const covered=b=>!!entry(b);
 const oldDraw=g.draw;g.draw=function(...a){if(g.selectedBuilding!==selected){selected=g.selectedBuilding;if(covered(selected)){events.set(selected,now());audit.triggers.push({key:selected.type,level:selected.level,t:now(),trigger:'native selectedBuilding transition',world:[selected.x,selected.y]});}}return oldDraw.apply(this,a);};
 function effect(c,b,behind){if(!covered(b))return;const t=events.get(b);if(t===undefined)return;const age=now()-t,i=Math.floor(age*M.fps/1000);if(i<0||i>=45)return;const q=entry(b),native=win.woodlandArt.buildingLayout(b),r=b.level===1?refs[b.type]:{w:native.visibleW||native.w,h:native.visibleH||native.h},fit=Math.min(r.w/(q.bounds[2]-q.bounds[0]),r.h/(q.bounds[3]-q.bounds[1])),s=win.buildingVisualScaleR42?.(b,q.bounds,fit)??fit,ox=b.x-q.anchor[0]*s,oy=b.y+26-q.anchor[1]*s;
 for(const e of q.effects){if(!!e.behind!==behind)continue;const layer=M.layers[e.layer],im=images.get(layer.files[i]);if(!im){audit.empty++;throw Error('Missing support effect');}c.save();if(e.clip){c.beginPath();e.clip.forEach((p,j)=>c[j?'lineTo':'moveTo'](ox+p[0]*s,oy+p[1]*s));c.closePath();c.clip();}if(e.ellipseClip){const [cx,cy,rx,ry]=e.ellipseClip;c.beginPath();c.ellipse(ox+cx*s,oy+cy*s,rx*s,ry*s,0,0,Math.PI*2);c.clip();}const es=e.scale*s;c.drawImage(im,ox+e.at[0]*s-layer.sourceAnchor[0]*es,oy+e.at[1]*s-layer.sourceAnchor[1]*es,im.width*es,im.height*es);c.restore();audit.counts[e.layer]=(audit.counts[e.layer]||0)+1;
 if(audit.frames.length<6000)audit.frames.push({key:b.type,level:b.level,visualLevel:q.level,t:now(),index:i,layer:e.layer,body:q.body,bodyScale:s,foot:[b.x,b.y+26],emitter:[ox+e.at[0]*s,oy+e.at[1]*s],source:layer.files[i]});}}
 const old=T.Building.prototype.draw;T.Building.prototype.draw=function(c,t,cached=false,...a){if(!cached)effect(c,this,true);const result=old.call(this,c,t,cached,...a);if(!cached)effect(c,this,false);return result;};
 return {audit,images,manifest:M};
};
