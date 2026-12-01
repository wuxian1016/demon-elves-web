/* Local visual-only wall/melee body; original native stone actions remain authoritative. */
window.installStoneWallR28=async function({g,T,load,manifest:M,preserved}){
 const images=new Map(),units=new WeakMap(),audit={frames:[],empty:0,delegated:0,actions:[]};
 await Promise.all(Object.values(M.directions).flatMap(q=>q.hands.flat()).map(async z=>images.set(z.file,await load(z.file))));
 if(!preserved?.setWallRenderer)throw Error("Missing preserved stone visual hook");
 const select=a=>{const action=a.stoneAction;if(!a.waveStone||a.dead||action?.kind!=='bite')return null;let v=units.get(a);if(!v){v={last:null,next:0};units.set(a,v)}
 if(v.last!==action){v.last=action;v.hand=v.next;v.next=1-v.next;const dx=(a.target?.x??a.x)-a.x,dy=(a.target?.y??a.y)-a.y;v.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'back':'front');audit.actions.push({direction:v.direction,hand:v.hand,hitAt:action.hitAt,world:[a.x,a.y]});}
 const q=M.directions[v.direction];if(!q)return null;const row=q.rowForAnatomicalHand[v.hand],hit=action.hitAt||750,age=action.age||0,index=age<hit*.3?0:age<hit?1:age<hit+300?2:3;return{direction:v.direction,hand:v.hand,row,index,z:q.hands[row][index],q,action};};
 preserved.setWallRenderer(function(c,a,d){const v=select(a);if(!v){audit.delegated++;return false}const actor=a;const z=v.z,im=images.get(z.file);if(!im){audit.empty++;throw Error('Unready wall pose '+z.file)}const s=M.worldBodyHeight/v.q.referenceBodyHeight;c.save();c.fillStyle='rgba(24,31,20,.13)';c.beginPath();c.ellipse(actor.x,actor.y+8,31,8,0,0,Math.PI*2);c.fill();c.drawImage(im,actor.x-z.anchor[0]*s,actor.y+M.worldFootOffset-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
 if(g.ghostElfAPI?.host!==actor){const paint=()=>{c.fillStyle='#15231b';c.fillRect(actor.x-31,actor.y-131,62,7);c.fillStyle='#65d981';c.fillRect(actor.x-30,actor.y-130,60*Math.max(0,actor.hp/actor.maxHp),5);};if(!window.previewEngine?.healthLayoutR46?.custom(c,actor,{x:actor.x-31,y:actor.y-131,w:62,h:7},actor.hp/actor.maxHp,'stone',paint))paint();else c.fillStyle='#65d981';}
 if(audit.frames.length<16000)audit.frames.push({direction:v.direction,hand:v.hand,index:v.index,file:z.file,foot:[actor.x,actor.y+M.worldFootOffset],scale:s,actionAge:v.action.age,hitAt:v.action.hitAt,fired:v.action.fired,kind:v.action.kind});
 return true;});return{audit,images,select};
};
