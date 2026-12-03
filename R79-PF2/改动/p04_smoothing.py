# R79-PF2 patch 04: one sampling rule for every painted art cel (uniform clarity across all new-art overlays).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
anchor = "window.loadSprite=p=>{"
assert s.count(anchor) == 1
rule = r"""// R79-PF2: half of the art overlays drew their cels with smoothing off (inherited from the native pixel-sprite
// pass), the other half with high-quality smoothing, so equal art looked crunchy or soft depending on who drew it.
// Every loaded art cel, and any same-size raster prepared from one, is now always sampled with high-quality smoothing.
// Native pixel sprites, UI and terrain caches are untouched.
const artCelsR79PF2=new WeakSet();window.artCelsR79PF2=artCelsR79PF2;
(()=>{const P=CanvasRenderingContext2D.prototype,D=P.drawImage;P.drawImage=function(im,...a){if(im&&artCelsR79PF2.has(im)){const cv=this.canvas;if(cv&&cv!==mainCanvas&&cv.width===im.width&&cv.height===im.height&&(a.length===2||a.length===4)&&a[0]===0&&a[1]===0)artCelsR79PF2.add(cv);if(!this.imageSmoothingEnabled||this.imageSmoothingQuality!=='high'){const e=this.imageSmoothingEnabled,q=this.imageSmoothingQuality;this.imageSmoothingEnabled=true;this.imageSmoothingQuality='high';try{return D.call(this,im,...a)}finally{this.imageSmoothingEnabled=e;this.imageSmoothingQuality=q}}}return D.call(this,im,...a)}})();
"""
s = s.replace(anchor, rule + anchor)
old = "const original=await imageUnits.get(source);const drawable=clearBuildingBackdrop(p,original);"
assert s.count(old) == 1
s = s.replace(old, old + "artCelsR79PF2.add(original);artCelsR79PF2.add(drawable);")
open(p, 'w', encoding='utf-8').write(s); print('smoothing rule installed')
