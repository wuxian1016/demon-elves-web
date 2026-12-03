/* R79-PF2 · redesigned anti-air shell trajectory (user 2026-12-03: 防空炮的弹道没了，重新设计一个).
   Draw-only: native projectile creation, flight path, hit test and damage are untouched.
   A shell is a hot tracer with a tapered glowing tail that follows its real (arcing) path; where it ends
   a flak burst opens in the air (flash, sparks, smoke puff). Brighter and longer from L2 and L4. */
window.installAaTracerR79PF2=function({g,win}){
 const trails=new WeakMap(),live=new Set(),bursts=[],audit={shells:0,bursts:0,draws:0};
 const STYLE=[null,
  {core:'255,236,170',glow:'255,146,38',len:9,head:3.4,halo:11,burst:20},
  {core:'255,244,200',glow:'255,178,40',len:11,head:3.8,halo:12.5,burst:23},
  {core:'255,252,236',glow:'255,210,86',len:13,head:4.2,halo:14,burst:27}];
 const tier=l=>l>=4?3:l>=2?2:1;
 const clock=()=>Number.isFinite(g.supportTime)?g.supportTime:performance.now();
 function draw(c,p,x,y,angle,level){
  const st=STYLE[tier(level)];let tr=trails.get(p);
  if(!tr){tr={pts:[],stamp:null,last:null};trails.set(p,tr);live.add(p);audit.shells++;}
  const t=clock();
  if(tr.stamp!==t){tr.stamp=t;tr.pts.unshift(x,y);if(tr.pts.length>st.len*2)tr.pts.length=st.len*2;}else{tr.pts[0]=x;tr.pts[1]=y;}
  tr.last={x,y,level};audit.draws++;
  const pts=tr.pts,n=pts.length/2;
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
  for(let i=n-1;i>0;i--){
   const a=1-i/n,x0=pts[2*i],y0=pts[2*i+1],x1=pts[2*i-2],y1=pts[2*i-1];
   c.strokeStyle='rgba('+st.glow+','+(.46*a).toFixed(3)+')';c.lineWidth=st.head*2.6*a+1;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
   c.strokeStyle='rgba('+st.core+','+(.9*a).toFixed(3)+')';c.lineWidth=st.head*1.1*a+.6;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  }
  const h=c.createRadialGradient(x,y,0,x,y,st.halo);
  h.addColorStop(0,'rgba('+st.core+',.95)');h.addColorStop(.35,'rgba('+st.glow+',.55)');h.addColorStop(1,'rgba('+st.glow+',0)');
  c.fillStyle=h;c.beginPath();c.arc(x,y,st.halo,0,Math.PI*2);c.fill();
  c.globalCompositeOperation='source-over';c.translate(x,y);c.rotate(angle);
  c.fillStyle='rgba(255,251,238,1)';c.beginPath();c.ellipse(0,0,st.head*1.55,st.head*.8,0,0,Math.PI*2);c.fill();
  c.restore();return true;
 }
 function flush(){
  for(const p of live){
   if(!p.dead&&g.projectiles?.includes(p))continue;
   live.delete(p);const tr=trails.get(p);
   if(tr?.last){bursts.push({x:tr.last.x,y:tr.last.y,level:tr.last.level,t0:clock(),seed:(audit.bursts*2.399963)%6.283});audit.bursts++;}
  }
  if(bursts.length>48)bursts.splice(0,bursts.length-48);
 }
 const LIFE=480;
 function drawBursts(c,inView){
  flush();if(!bursts.length)return;const t=clock();
  for(let i=bursts.length-1;i>=0;i--){
   const b=bursts[i],age=t-b.t0;if(age>LIFE||age<0){bursts.splice(i,1);continue;}
   if(inView&&!inView(b.x,b.y,40))continue;
   const st=STYLE[tier(b.level)],k=age/LIFE;c.save();
   const r=st.burst*(.45+.75*Math.sqrt(k)),sm=c.createRadialGradient(b.x,b.y-2*k,0,b.x,b.y-2*k,r);
   sm.addColorStop(0,'rgba(62,57,54,'+(.72*(1-k)).toFixed(3)+')');sm.addColorStop(.7,'rgba(88,82,77,'+(.42*(1-k)).toFixed(3)+')');sm.addColorStop(1,'rgba(96,90,84,0)');
   c.fillStyle=sm;c.beginPath();c.arc(b.x,b.y-2*k,r,0,Math.PI*2);c.fill();
   c.globalCompositeOperation='lighter';
   if(age<170){const f=1-age/170,fr=st.burst*(.35+.55*age/170),fl=c.createRadialGradient(b.x,b.y,0,b.x,b.y,fr);
    fl.addColorStop(0,'rgba(255,255,238,'+f.toFixed(3)+')');fl.addColorStop(.4,'rgba('+st.glow+','+(.85*f).toFixed(3)+')');fl.addColorStop(1,'rgba('+st.glow+',0)');
    c.fillStyle=fl;c.beginPath();c.arc(b.x,b.y,fr,0,Math.PI*2);c.fill();}
   if(age<220){const q=age/220;c.strokeStyle='rgba('+st.core+','+(.75*(1-q)).toFixed(3)+')';c.lineWidth=2.2*(1-q)+.6;c.beginPath();c.ellipse(b.x,b.y,st.burst*(.4+.9*q),st.burst*(.32+.72*q),0,0,Math.PI*2);c.stroke();}
   c.lineCap='round';c.lineWidth=1.5;c.strokeStyle='rgba('+st.core+','+(.95*(1-k)).toFixed(3)+')';c.beginPath();
   for(let s=0;s<8;s++){const a=b.seed+s*.785398,d0=st.burst*(.2+.95*k),d1=d0+3.5*(1-k)+1.5;c.moveTo(b.x+Math.cos(a)*d0,b.y+Math.sin(a)*d0*.8);c.lineTo(b.x+Math.cos(a)*d1,b.y+Math.sin(a)*d1*.8);}
   c.stroke();c.restore();
  }
 }
 const old=g.drawRepairEffects;
 g.drawRepairEffects=function(ctx,inView,...rest){const r=old.call(this,ctx,inView,...rest);try{drawBursts(ctx,inView)}catch(e){audit.error=String(e)}return r};
 const api={draw,audit,bursts};window.aaShellR79PF2=api;if(win)win.aaShellR79PF2=api;return api;
};
