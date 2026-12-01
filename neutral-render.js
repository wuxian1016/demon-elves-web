// Independent web preview: suppress the native full-scene red evolution wash.
// Only a paint-query is replaced. Evolution, camera quake, timings, damage,
// identity palettes, card buffs, fire, HUD and object-local effects stay native.
window.installNeutralRender=function({g}){
 const original=g.evolveTintAlpha,log={queries:0,suppressed:0,lastNativeAlpha:0};
 g.evolveTintAlpha=function(){const a=original.apply(this,arguments);log.queries++;log.lastNativeAlpha=a;if(a>0)log.suppressed++;return 0;};
 return {log,scope:'evolution full-screen black/red wash only; no sprite recoloring',restore(){g.evolveTintAlpha=original;}};
};
