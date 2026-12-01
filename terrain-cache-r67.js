/* Web renderer only. Keep native world geometry, source art and tile budget. */
(function(){
'use strict';
window.installTerrainCacheR67=function({g}){
  const original=g.drawTerrainTiles200;
  if(typeof original!=='function'||typeof g.sceneCacheScale!=='function')return {installed:false};
  const wrapped=function(ctx,...args){
    // Network render paths were not covered by the single-player acceptance.
    if(this.networkMode||this.onlineMode||this.networkDrawCamera627||this.networkAuthorityPhases627)return original.call(this,ctx,...args);
    const scale=this.sceneCacheScale,own=Object.prototype.hasOwnProperty.call(this,'sceneCacheScale');
    const smooth=ctx.imageSmoothingEnabled,quality=ctx.imageSmoothingQuality;
    this.sceneCacheScale=function(z){const exact=scale.call(this,z);return Number.isFinite(exact)&&exact>0?Math.ceil(exact*4)/4:exact;};
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    try{return original.call(this,ctx,...args);}
    finally{if(own)this.sceneCacheScale=scale;else delete this.sceneCacheScale;ctx.imageSmoothingEnabled=smooth;ctx.imageSmoothingQuality=quality;}
  };
  g.drawTerrainTiles200=wrapped;
  return {installed:true,scope:'single-player terrain cache only',dispose(){if(g.drawTerrainTiles200===wrapped)g.drawTerrainTiles200=original;}};
};
})();
