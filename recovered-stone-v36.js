/* Approved v36 walk/throw recovery; visual state selection only. Wall body remains explicit missing. */
window.installRecoveredStoneV36=async function({g,win,T,load,manifest:M}){
 const images=new Map(),motion=new WeakMap(),audit={frames:[],empty:0,missingWallDraws:0};await Promise.all([...Object.values(M.walk).flat(),...Object.values(M.throw).flat()].map(async z=>images.set(z.file,await load(z.file))));
 let wallRenderer=null; const old=T.Hound.prototype.draw;
 T.Hound.prototype.draw=function(c,...args){if(!this.waveStone||this.dead)return old.call(this,c,...args);const a=this,prev=motion.get(a),dx=prev?a.x-prev.x:0,dy=prev?a.y-prev.y:0;let d=a.sideways?(a.facing<0?'left':'right'):(a.facingV<0?'back':'front');if(Math.hypot(dx,dy)>.001)d=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'back':'front');else if(prev)d=prev.d;const action=a.stoneAction;if(action&&a.target){const tx=a.target.x-a.x,ty=a.target.y-a.y;d=Math.abs(tx)>Math.abs(ty)?(tx<0?'left':'right'):(ty<0?'back':'front')}motion.set(a,{x:a.x,y:a.y,d});
 if(action?.kind==='bite'&&wallRenderer?.(c,a,d))return;
 let state=action?.kind==='throw'?'throw':action?'wall-pending':a.stoneWalking?'walk':'idle',seq=state==='throw'?M.throw[d]:M.walk[d],i=0;
 if(state==='throw'){const age=action.age,hit=action.hitAt||937.5;i=age<hit*.33?0:age<hit*.65?1:age<hit?2:age<hit+150?3:age<hit+330?4:5;}else if(state==='walk')i=Math.floor((a.stoneWalkElapsed||0)%1580/(1580/6));else if(state==='wall-pending')audit.missingWallDraws++;
 const z=seq[i],im=images.get(z.file),s=116/z.scaleBodyHeight;if(!im){audit.empty++;throw Error('Unready stone '+z.file)}c.save();c.fillStyle='rgba(24,31,20,.13)';c.beginPath();c.ellipse(a.x,a.y+8,31,8,0,0,Math.PI*2);c.fill();c.drawImage(im,a.x-z.anchor[0]*s,a.y+11-z.anchor[1]*s,im.width*s,im.height*s);c.restore();
 if(g.ghostElfAPI?.host!==a){const paint=()=>{c.fillStyle='#15231b';c.fillRect(a.x-31,a.y-131,62,7);c.fillStyle='#65d981';c.fillRect(a.x-30,a.y-130,60*Math.max(0,a.hp/a.maxHp),5);};if(!window.previewEngine?.healthLayoutR46?.custom(c,a,{x:a.x-31,y:a.y-131,w:62,h:7},a.hp/a.maxHp,'stone',paint))paint();else c.fillStyle='#65d981';}
 if(audit.frames.length>=6000)audit.frames.shift();audit.frames.push({state,d,index:i,file:z.file,foot:[a.x,a.y+11],scale:s,actionAge:action?.age,hitAt:action?.hitAt});
 };return {audit,images,setWallRenderer(fn){wallRenderer=fn;}};
};
