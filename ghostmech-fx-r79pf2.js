/* R79-PF2 · ghost robot made more ornate (user 2026-12-03: 幽灵机器人在现在的基础上设计的再更加华丽一点，动作攻击动画啥的保持不变).
   Draw-only flourishes around the unchanged body cels: a slowly turning gold rune ring under the feet, a soft
   spectral aura behind, sparkle motes orbiting the body and a periodic glint on the chest gem. Every pose,
   action, attack and cast keeps its own frames and timing; nothing here touches state, hit tests or damage. */
window.installGhostMechFxR79PF2=function({g,win}){
 const gd=win?.ghostDirectionalBN;if(!gd||typeof gd.drawMech!=='function')return null;
 const inner=gd.drawMech,audit={draws:0,errors:0};
 const clock=()=>Number.isFinite(g.supportTime)?g.supportTime:performance.now();
 const TAU=Math.PI*2;
 function star(c,x,y,s,al,col){
  if(!(s>.05)||!(al>.01))return;
  const r=s*2.4,gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+col+','+al.toFixed(3)+')');gr.addColorStop(1,'rgba('+col+',0)');
  c.fillStyle=gr;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  c.strokeStyle='rgba('+col+','+Math.min(1,al*1.1).toFixed(3)+')';c.lineWidth=.9;c.beginPath();c.moveTo(x-s*2.2,y);c.lineTo(x+s*2.2,y);c.moveTo(x,y-s*2.2);c.lineTo(x,y+s*2.2);c.stroke();
 }
 function behind(c,a,t){
  const x=a.x,foot=a.y+12,R=40;
  c.save();c.globalCompositeOperation='lighter';
  // gold rune ring on the ground
  c.translate(x,foot);c.scale(1,.42);
  const rg=c.createRadialGradient(0,0,R*.25,0,0,R*1.18);
  rg.addColorStop(0,'rgba(130,255,240,0)');rg.addColorStop(.68,'rgba(130,255,240,.09)');rg.addColorStop(.9,'rgba(255,214,120,.2)');rg.addColorStop(1,'rgba(255,214,120,0)');
  c.fillStyle=rg;c.beginPath();c.arc(0,0,R*1.18,0,TAU);c.fill();
  c.lineWidth=1.5;c.strokeStyle='rgba(255,222,140,.6)';c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
  c.lineWidth=1;c.strokeStyle='rgba(150,255,240,.45)';c.beginPath();c.arc(0,0,R*.76,0,TAU);c.stroke();
  const rot=t*.00055;c.fillStyle='rgba(255,238,175,.85)';
  for(let i=0;i<8;i++){const q=rot+i*TAU/8;c.save();c.translate(Math.cos(q)*R*.88,Math.sin(q)*R*.88);c.rotate(q);c.beginPath();c.moveTo(0,-2.8);c.lineTo(1.7,0);c.lineTo(0,2.8);c.lineTo(-1.7,0);c.closePath();c.fill();c.restore();}
  c.restore();
  // spectral aura behind the body
  c.save();c.globalCompositeOperation='lighter';
  const pulse=.88+.12*Math.sin(t*.0035),cy=a.y-40,ar=58*pulse,ag=c.createRadialGradient(x,cy,4,x,cy,ar);
  ag.addColorStop(0,'rgba(178,120,255,.22)');ag.addColorStop(.5,'rgba(110,232,255,.1)');ag.addColorStop(1,'rgba(110,232,255,0)');
  c.fillStyle=ag;c.beginPath();c.arc(x,cy,ar,0,TAU);c.fill();c.restore();
 }
 function front(c,a,t){
  c.save();c.globalCompositeOperation='lighter';
  const x=a.x,cy=a.y-44;
  for(let i=0;i<6;i++){
   const ph=t*.0014+i*TAU/6,r=38+5*Math.sin(t*.0021+i),py=cy+Math.sin(ph)*r*.42-7*Math.sin(t*.0029+i*2.1),depth=Math.sin(ph);
   const s=1.5+1.1*(.5+.5*Math.sin(t*.0062+i*1.7));
   star(c,x+Math.cos(ph)*r,py,s,depth<0?.3:.85,i%2?'255,228,150':'170,255,246');
  }
  // chest-gem glint (front view) / spirit-flame glint (other views), every 2.4 s
  const k=(t%2400)/2400;
  if(k<.13){const f=Math.sin(k/.13*Math.PI),front=!a.sideways&&!(a.facingV<0);star(c,x+(front?0:(a.facing<0?-4:4)),front?a.y-39:a.y-86,6.5*f,.95*f,'255,255,255');}
  c.restore();
 }
 gd.drawMech=function(c,a,...args){
  if(!a||a.dead||!a.ghostMechBN)return inner.call(this,c,a,...args);
  const t=clock();try{behind(c,a,t)}catch(e){audit.errors++}
  const r=inner.call(this,c,a,...args);
  if(r!==false){try{front(c,a,t)}catch(e){audit.errors++}}
  audit.draws++;return r;
 };
 const api={audit};window.ghostMechFxR79PF2=api;return api;
};
