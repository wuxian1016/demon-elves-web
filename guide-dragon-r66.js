/* R66: only the isolated first-use teleport tutorial dragon painter. */
window.prepareGuideDragonR66=function(modules){
 const key='art163/ghost/guide-mech-bind.js',original=modules[key];
 const before=original.toString(),needle='const paintDragon=(c,v)=>art.character(c,v,2,.57);';
 if(before.split(needle).length!==2)throw Error('R66 tutorial dragon signature changed');
 const after=before.replace(needle,"const paintDragon=(c,v)=>{if(typeof w.guideDragonR66!=='function')throw Error('R66 tutorial dragon not ready');return w.guideDragonR66(c,v,.57);};");
 modules[key]=Function('return ('+after+')')();
 return {module:key,renderCallsReplaced:1,original};
};
window.installGuideDragonR66=function({win,side,frontback}){
 const audit={draws:0,missing:0,frames:[]};
 win.guideDragonR66=function(c,a,scale){
  const attacking=a.actionKind==='attack'&&a.actionAnim>0;
  const adapter=(attacking?a.attackSideways:a.sideways)?side:frontback;
  if(!a.dragonEvolved||!adapter.paint(c,a,scale)){audit.missing++;throw Error('R66 tutorial approved dragon pose unavailable');}
  audit.draws++;if(audit.frames.length>=2400)audit.frames.shift();
  audit.frames.push({...adapter.audit.frames.at(-1),scope:'teleport-tutorial',renderScale:scale});return true;
 };
 return {audit};
};
