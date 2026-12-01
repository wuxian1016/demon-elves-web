/* R61: keep a legal centered building group stable after moving-unit rail resolution. */
(function(root){
 function resolve(rows,bodies,blocked,safe,gap,history,now=performance.now()){
  const u=gap/4,hit=(a,b)=>a.x<b.x+b.w+u-1e-6&&a.x+a.w>b.x-u+1e-6&&a.y<b.y+b.h+u-1e-6&&a.y+a.h>b.y-u+1e-6;
  for(const q of rows){if(!q.entity?.type||!(q.entity.level>0))continue;const key=q.entity,p=history.get(key),goal=q.rect,b=q.body;
   if(p&&!q.unresolved&&!q.r57&&p.rect.w===goal.w&&p.rect.h===goal.h){const from={...p.rect,x:p.rect.x+b.x-p.body.x,y:p.rect.y+b.y-p.body.y},cx=b.x+b.w/2;
    if(Math.abs(goal.x+goal.w/2-cx)<=.500001&&Math.abs(from.x+from.w/2-cx)<=.500001&&Math.abs(from.x-goal.x)<=.500001){
     const obs=[...bodies,...blocked,...rows.filter(v=>v!==q).map(v=>v.rect)],inside=r=>r.x>=safe.x&&r.y>=safe.y&&r.x+r.w<=safe.x+safe.w&&r.y+r.h<=safe.y+safe.h,clear=r=>inside(r)&&!obs.some(o=>hit(r,o));
     const dy=goal.y-from.y,step=Math.min(3*u,90*u*Math.max(0,Math.min(50,now-p.at))/1000);let next=null;
     if(clear(from)){
      if(dy<0)next=from; // A solver-only conflict that the rail already removed must not displace this bar.
      else{const proposed={...goal,y:from.y+Math.min(dy,step)},sweep={...from,h:from.h+Math.min(dy,step)};next=clear(proposed)&&clear(sweep)?proposed:from;}
     }else{
      // A real body may enter: accept only the nearest clear vertical boundary within one short step.
      const ys=[goal.y,...obs.flatMap(o=>[o.y-from.h-u,o.y+o.h+u])];
      const options=ys.filter(y=>Math.abs(y-from.y)<=step+1e-6&&y>=Math.min(goal.y,from.y)-1e-6&&y<=Math.max(goal.y,from.y)+1e-6).map(y=>({...goal,y})).filter(clear).sort((a,b)=>Math.abs(a.y-from.y)-Math.abs(b.y-from.y));
      next=options[0]||null;
     }
     if(next){q.rect=next;q.verticalHold={delta:next.y-from.y,pending:Math.abs(next.y-goal.y)>.01,solverY:goal.y};}
    }
   }
   history.set(key,{rect:{...q.rect},body:{...b},at:now});
  }return rows;
 }
 root.R61VerticalHold={resolve};
})(typeof window==='undefined'?globalThis:window);

/* R59 render-only recovery to a newly free centered slot. Other bars never move. */
(function(root){
 function resolve(rows,bodies,blocked,safe,gap,history,now=performance.now()){
  const u=gap/4,hit=(a,b,p=1*u)=>a.x<b.x+b.w+p-1e-6&&a.x+a.w>b.x-p+1e-6&&a.y<b.y+b.h+p-1e-6&&a.y+a.h>b.y-p+1e-6;
  for(const q of rows){const key=q.entity||q.stableId,prev=history.get(key),goal=q.rect,b=q.body,cx=b.x+b.w/2;
   if(!q.unresolved&&!q.r57&&prev&&prev.rect.w===goal.w&&prev.rect.h===goal.h&&Math.abs(goal.x+goal.w/2-cx)<=.500001){
    const from={...prev.rect,x:prev.rect.x+b.x-prev.body.x,y:prev.rect.y+b.y-prev.body.y},dx=goal.x-from.x,dy=goal.y-from.y;
    if(Math.abs(dx)>.6*u){
     const obs=[...bodies,...blocked,...rows.filter(v=>v!==q).map(v=>v.rect)],inside=r=>r.x>=safe.x&&r.y>=safe.y&&r.x+r.w<=safe.x+safe.w&&r.y+r.h<=safe.y+safe.h;
     const clear=r=>inside(r)&&!obs.some(o=>hit(r,o));
     const segment=(a,b)=>{for(const o of obs){const lim=[[a.x,b.x-a.x,o.x-a.w-u+1e-6,o.x+o.w+u-1e-6],[a.y,b.y-a.y,o.y-a.h-u+1e-6,o.y+o.h+u-1e-6]];let lo=0,hi=1;for(const[v,d,mn,mx]of lim){if(Math.abs(d)<1e-9){if(v<=mn||v>=mx){lo=2;break}}else{let s=(mn-v)/d,e=(mx-v)/d;if(s>e)[s,e]=[e,s];lo=Math.max(lo,s);hi=Math.min(hi,e)}}if(lo<=hi&&hi>=0&&lo<=1)return false}return true};
     if(clear(from)){
      const vertical={...from,y:Math.min(from.y,goal.y)},distance=Math.hypot(dx,dy),step=Math.min(3*u,120*u*Math.max(0,Math.min(50,now-prev.at))/1000);
      let waypoint=segment(from,goal)?goal:clear(vertical)&&segment(from,vertical)&&segment(vertical,goal)?vertical:null;
      if(waypoint){const d=Math.hypot(waypoint.x-from.x,waypoint.y-from.y),k=Math.min(1,step/Math.max(d,.0001));const next={...goal,x:from.x+(waypoint.x-from.x)*k,y:from.y+(waypoint.y-from.y)*k};if(clear(next)){q.rect=next;q.centerReturn={pending:k<1||waypoint!==goal,step:Math.hypot(next.x-from.x,next.y-from.y)}}}
      else{q.rect=from;q.centerReturn={pending:true,blocked:true,step:0};}
     }
    }
   }
  }
  for(const q of rows)history.set(q.entity||q.stableId,{rect:{...q.rect},body:{...q.body},at:now});return rows;
 }
 root.R59CenteredReturn={resolve};
})(typeof window==='undefined'?globalThis:window);

/* R58: R57 fixed-side rail, continuous entry/return from actual last painted rectangle. */
(function(root){
 const hit=(a,b,p=0)=>a.x<b.x+b.w+p-1e-7&&a.x+a.w>b.x-p+1e-7&&a.y<b.y+b.h+p-1e-7&&a.y+a.h>b.y-p+1e-7;
 const motionY=q=>Number.isFinite(q.entity?.y)?q.entity.y:q.body.y;
 const edge=(a,b)=>Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h));
 function resolve(result,bodies,entities,safe,blocked,gap,state,now=performance.now()){
  const started=performance.now(),u=gap/4,changes=[],failures=[],eligible=q=>q.kind==='slime'&&q.w<=16.1*u&&q.h<=4.1*u&&!q.head,history=state.history||(state.history=new Map());
  const alive=new Set(result.map(q=>q.entity||q.stableId));for(const k of state.keys())if(!alive.has(k))state.delete(k);for(const k of history.keys())if(!alive.has(k))history.delete(k);
  for(const q of result.filter(eligible)){
   const key=q.entity||q.stableId,h=history.get(key);if(state.has(key)||q.unresolved||!h||motionY(q)>=h.motionY-1e-6)continue;
   const choices=[];for(let i=0;i<bodies.length;i++){const t=bodies[i];if(!entities[i]?.type||!(entities[i]?.level>0))continue;const below=q.rect.y-(t.y+t.h+u);if(below<0||below>8*u||q.rect.x+q.w<t.x||q.rect.x>t.x+t.w)continue;for(const side of ['right','left']){const x=side==='right'?t.x+t.w+u:t.x-q.w-u;choices.push({i,side,d:Math.abs(x-q.rect.x)});}}
   choices.sort((a,b)=>a.d-b.d);if(choices[0]){const z=choices[0];state.set(key,{tower:entities[z.i],side:z.side,towerBox:{...bodies[z.i]},rect:{...h.rect},bodyY:h.bodyY,motionY:h.motionY,at:h.at,mode:'entry'});}
  }
  // Two nearby visible slime bars share the entry corridor. Reserve both actual paints
  // before the normal solver can move the second bar through the first one.
  for(const q of result.filter(eligible)){
   const key=q.entity||q.stableId,hist=history.get(key);if(state.has(key)||!hist||motionY(q)>=hist.motionY-1e-6)continue;
   const peer=result.find(v=>v!==q&&eligible(v)&&state.has(v.entity||v.stableId)&&Math.abs(v.body.x-q.body.x)<8*u&&Math.abs(v.body.y-q.body.y)<18*u);
   if(peer){const a=state.get(peer.entity||peer.stableId);state.set(key,{tower:a.tower,side:a.side,towerBox:{...a.towerBox},rect:{...hist.rect},bodyY:hist.bodyY,motionY:hist.motionY,at:hist.at,mode:'entry'});}
  }
  const todo=result.filter(q=>eligible(q)&&((q.unresolved&&q.domainCount===0)||state.has(q.entity||q.stableId))),targets=new Set(todo),done=new Set(),locked=result.filter(q=>!targets.has(q)).map(q=>q.rect);
  for(const q of todo.sort((a,b)=>a.stableId-b.stableId)){
   const key=q.entity||q.stableId,prev=state.get(key),b=q.body,w=q.w,h=q.h,old={...q.rect};
   // Reserve unprocessed bars at their actual previous paint, not their newly proposed normal slots.
   const reserved=todo.filter(v=>v!==q&&!done.has(v)).map(v=>history.get(v.entity||v.stableId)?.rect||v.rect);
   const obs=[...bodies.map(z=>[z,u]),...blocked.map(z=>[z,u]),...[...locked,...reserved].map(z=>[z,gap/2])];
   const clear=r=>r.x>=safe.x&&r.y>=safe.y&&r.x+w<=safe.x+safe.w&&r.y+h<=safe.y+safe.h&&!obs.some(([z,p])=>hit(r,z,p));
   const bi=prev?entities.indexOf(prev.tower):-1,t=bi>=0?bodies[bi]:null,prior=prev&&t?{x:prev.rect.x+t.x-prev.towerBox.x,y:prev.rect.y+t.y-prev.towerBox.y,w,h}:null;
   let drift=0;if(prior&&!clear(prior)&&prev){const dy=b.y-prev.bodyY,shifted={...prior,y:prior.y+dy};if(Math.abs(dy)<=3*u&&clear(shifted)){prior.y=shifted.y;drift=Math.abs(dy);}}
   const limit=Math.max(14*u,prior?edge(prior,b):0),near=r=>edge(r,b)<=limit+1e-5;
   function rail(t,side){const x=side==='right'?t.x+t.w+u:t.x-w-u,ideal=b.y-gap-h,ys=[ideal,...obs.map(([z,p])=>z.y+z.h+p),...obs.map(([z,p])=>z.y-h-p)];return ys.map(y=>({x,y,w,h})).filter(r=>edge(r,b)<=14*u+1e-6&&clear(r)).sort((a,c)=>Math.abs(a.y-ideal)-Math.abs(c.y-ideal)||a.y-c.y)[0];}
   // Visibility graph in the same local corridor. Every segment is collision checked; no teleport fallback.
   function pathStep(from,goal,step){
    const obstacles=obs.map(([z,p])=>({l:z.x-w-p,r:z.x+z.w+p,t:z.y-h-p,b:z.y+z.h+p}));
    function segment(a,b){for(const o of obstacles){let lo=0,hi=1;for(const [v,d,mn,mx]of[[a.x,b.x-a.x,o.l+1e-6,o.r-1e-6],[a.y,b.y-a.y,o.t+1e-6,o.b-1e-6]]){if(Math.abs(d)<1e-9){if(v<=mn||v>=mx){lo=2;break;}}else{let s=(mn-v)/d,e=(mx-v)/d;if(s>e)[s,e]=[e,s];lo=Math.max(lo,s);hi=Math.min(hi,e);}}if(lo<=hi&&hi>=0&&lo<=1)return false;}return true;}
    const point=(x,y)=>({x,y,w,h});
    const advance=to=>{const d=Math.hypot(to.x-from.x,to.y-from.y),k=Math.min(1,step/Math.max(d,.0001));return point(from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*k)};
    if(!clear(from)){
     // A newly arrived body can invalidate the last paint. Permit only a bounded,
     // monotonically decreasing-overlap escape, never a new remote slot.
     const area=r=>obs.reduce((sum,[z,p])=>sum+Math.max(0,Math.min(r.x+w,z.x+z.w+p)-Math.max(r.x,z.x-p))*Math.max(0,Math.min(r.y+h,z.y+z.h+p)-Math.max(r.y,z.y-p)),0);
     const pts=[];for(const o of obstacles)pts.push(point(o.l,from.y),point(o.r,from.y),point(from.x,o.t),point(from.x,o.b));
     pts.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y));
     for(const p of pts)if(Math.hypot(p.x-from.x,p.y-from.y)<=step+1e-6&&near(p)&&clear(p)){let last=area(from),ok=true;for(let i=1;i<=8;i++){const r=point(from.x+(p.x-from.x)*i/8,from.y+(p.y-from.y)*i/8),v=area(r);if(v>last+1e-6){ok=false;break;}last=v;}if(ok)return p;}
     return null;
    }if(segment(from,goal)){const r=advance(goal);return near(r)&&clear(r)?r:null;}
    // R60: entry may route around a nearby body inside the existing near() limit; keep return corridor unchanged.
    const entering=prev?.mode==='entry',xmin=entering?Math.min(from.x,goal.x,b.x-w-limit):Math.min(from.x,goal.x)-2*u,xmax=entering?Math.max(from.x,goal.x,b.x+b.w+limit):Math.max(from.x,goal.x)+2*u,nodes=[from,goal];
    for(const o of obstacles)for(const [x,y]of[[o.l,o.t],[o.l,o.b],[o.r,o.t],[o.r,o.b]]){const p=point(x,y);if(x>=xmin&&x<=xmax&&near(p)&&clear(p)&&!nodes.some(n=>Math.hypot(n.x-x,n.y-y)<.001))nodes.push(p);}
    const dist=nodes.map(()=>Infinity),back=nodes.map(()=>-1),used=new Set();dist[0]=0;
    for(let k=0;k<nodes.length;k++){let i=-1;for(let j=0;j<nodes.length;j++)if(!used.has(j)&&(i<0||dist[j]<dist[i]))i=j;if(i<0||!Number.isFinite(dist[i])||i===1)break;used.add(i);for(let j=0;j<nodes.length;j++)if(!used.has(j)&&segment(nodes[i],nodes[j])){const d=dist[i]+Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);if(d<dist[j]){dist[j]=d;back[j]=i;}}}
    if(back[1]<0)return null;let j=1;while(back[j]>0)j=back[j];const r=advance(nodes[j]);return near(r)&&clear(r)?r:null;
   }
   let chosen=null,attachment=prev,mode='rail',goal=null;
   if(prev&&t){
    const movingAway=motionY(q)>prev.motionY+1e-6,movingToward=motionY(q)<prev.motionY-1e-6,exiting=(prev.mode==='return'&&!movingToward)||(!q.unresolved&&b.y>t.y+t.h+gap+h&&movingAway);
    goal=exiting&&clear(old)?old:rail(t,prev.side);mode=exiting?'return':prev.mode==='entry'?'entry':'rail';
    const dt=Math.min(50,Math.max(0,now-prev.at)),speed=Math.max(90,Math.min(180,4000*Math.abs(b.y-prev.bodyY)/Math.max(dt,1)/u)),step=Math.max(0,Math.min(3*u,speed*u*dt/1000)-drift);
    if(goal)chosen=pathStep(prior,goal,step);
    if(!chosen&&clear(prior)&&near(prior)){chosen=prior;mode=exiting?'return':'entry';}
    if(chosen&&goal&&Math.hypot(chosen.x-goal.x,chosen.y-goal.y)<.01){if(exiting&&Math.hypot(chosen.x-old.x,chosen.y-old.y)<.01)mode='returned';else mode='rail';}
   }else if(!prev){
    const options=[];for(const i of q.blockingBodies||[])if(entities[i]?.type&&entities[i]?.level>0)for(const side of ['right','left']){const r=rail(bodies[i],side);if(r)options.push({i,side,r,d:Math.hypot(r.x+w/2-b.x-b.w/2,r.y-(b.y-gap-h))});}
    options.sort((a,b)=>a.d-b.d);if(options[0]){const z=options[0];attachment={tower:entities[z.i],side:z.side};const hist=history.get(key);if(hist){const start={...hist.rect};chosen=pathStep(start,z.r,Math.min(3*u,Math.max(90,Math.min(180,4000*Math.abs(b.y-hist.bodyY)/Math.max(1,now-hist.at)/u))*u*Math.min(50,Math.max(0,now-hist.at))/1000));if(!chosen&&clear(start))chosen=start;}else chosen=z.r;mode='entry';}
   }
   if(chosen){const t=bodies[entities.indexOf(attachment.tower)];q.rect={...chosen,slot:q.slot};q.unresolved=false;q.conflictArea=0;q.reason=null;q.blockingBodies=[];q.conflictingGroups=[];q.r57={mode,side:attachment.side,bodyEdgeDistance:edge(chosen,b),before:old};if(mode==='returned')state.delete(key);else state.set(key,{tower:attachment.tower,side:attachment.side,towerBox:{...t},rect:{...chosen},bodyY:b.y,motionY:motionY(q),at:now,mode});changes.push({id:q.stableId,...q.r57,after:q.rect});}
   else{failures.push({id:q.stableId,reason:'previous-paint-no-longer-legal-or-no-local-route'});q.r57={mode:'unresolved-continuity'};q.unresolved=q.unresolved||!clear(old);if(prev)state.set(key,{...prev,rect:{...old},bodyY:b.y,motionY:motionY(q),at:now,towerBox:t?{...t}:prev.towerBox});}
   locked.push(q.rect);done.add(q);
  }
  for(const q of result.filter(eligible))history.set(q.entity||q.stableId,{rect:{...q.rect},bodyY:q.body.y,motionY:motionY(q),at:now});
  resolve.last={ms:performance.now()-started,changes,failures};return result;
 }
 root.R57SlimeRail={resolve};
})(typeof window==='undefined'?globalThis:window);

/* Local visual candidate: read-only HP values and measured sprite alpha bounds. */
(function(root){
 const overlap=(a,b,p=0)=>a.x<b.x+b.w+p&&a.x+a.w>b.x-p&&a.y<b.y+b.h+p&&a.y+a.h>b.y-p;
 const layoutCache=new Map();
 function place(items,bodies,safe,blocked,gap=5){
  const started=performance.now(),area=(a,b,p=0)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w+p)-Math.max(a.x,b.x-p))*Math.max(0,Math.min(a.y+a.h,b.y+b.h+p)-Math.max(a.y,b.y-p));
  const ordered=items.map((q,index)=>({...q,index,priority:q.selected?3:q.ratio<1?2:1})).sort((a,b)=>b.priority-a.priority||(a.stableId??a.index)-(b.stableId??b.index));
  const origin=ordered[0]?.body||{x:0,y:0},round=v=>Math.round(v*1e6)/1e6,hashRect=r=>[r.x,r.y,r.w,r.h];
  const relative=r=>[round(r.x-origin.x),round(r.y-origin.y),round(r.w),round(r.h)];
  const cacheKey=JSON.stringify([ordered.map(q=>[q.stableId??q.index,q.priority,relative(q.body),q.w,q.h]),bodies.map(relative),hashRect(safe),blocked.map(hashRect)]);
  const previous=layoutCache.get(cacheKey);
  if(previous){const dx=origin.x-previous.origin.x,dy=origin.y-previous.origin.y,shift=r=>({...r,x:r.x+dx,y:r.y+dy});
   // Translation reuse is permitted only while every rectangle remains in the
   // current safe viewport and clear of the actual HUD. Shapes stay unchanged.
   const translated=previous.result.map(q=>({...q,rect:shift(q.rect)}));
   if(translated.every(q=>q.rect.x>=safe.x&&q.rect.y>=safe.y&&q.rect.x+q.rect.w<=safe.x+safe.w&&q.rect.y+q.rect.h<=safe.y+safe.h&&!blocked.some(b=>overlap(q.rect,b,1)))){
    const byId=new Map(translated.map(q=>[q.stableId??q.index,q]));const out=ordered.map(q=>({...byId.get(q.stableId??q.index),...q})).sort((a,b)=>a.index-b.index);place.last={ms:performance.now()-started,nodes:0,components:0,timedOut:false,cacheHit:true,groups:ordered.length};return out;
   }
  }
  const all=ordered.map(q=>{
   const b=q.body,w=q.w,h=q.h,cx=b.x+b.w/2,slots=[];
   // Three close top rows plus a bounded stagger. Near-side rectangles remain
   // attached by proximity, never by long leaders or a screen-wide search.
   for(let row=0;row<3;row++)for(const x of [cx-w/2,b.x,b.x+b.w-w,cx-w/2-Math.min(36,w*.6),cx-w/2+Math.min(36,w*.6)])slots.push({x,y:b.y-gap-h-row*(h+gap)});
   for(const y of [b.y,b.y+Math.min(b.h*.25,14),b.y-h/2])for(const x of [b.x-w-gap,b.x+b.w+gap])slots.push({x,y});
   // Snap within the same nearby band to the real opposing silhouettes. This
   // finds narrow 1-3 px clearances missed by fixed row increments.
   const lo=b.y-gap-h-2*(h+gap),hi=b.y+Math.min(b.h*.25,14),xs=[...new Set(slots.map(r=>r.x))];
   for(const x of xs)for(const obstacle of bodies){if(x+w<obstacle.x-1||x>obstacle.x+obstacle.w+1)continue;for(const y of [Math.ceil(obstacle.y+obstacle.h+1),Math.floor(obstacle.y-h-1)])if(y>=lo&&y<=hi)slots.push({x,y});}
   const seen=new Set(),candidates=[];
   for(const [slot,r]of slots.entries()){
    const rect={x:Math.max(Math.ceil(safe.x),Math.min(Math.floor(safe.x+safe.w-w),Math.round(r.x))),y:Math.round(r.y),w,h,slot};const key=rect.x+','+rect.y;if(seen.has(key))continue;seen.add(key);
    const dx=rect.x+w/2-cx,side=Math.abs(dx)>(b.w/2);
    const near=side?Math.abs(dx)<=(b.w+w)/2+gap+1:Math.abs(dx)<=Math.max(32,b.w/2);
    const inside=near&&rect.x>=safe.x&&rect.y>=safe.y&&rect.x+w<=safe.x+safe.w&&rect.y+h<=safe.y+safe.h;
    const bodyHits=[],hudHits=[];for(let i=0;i<bodies.length;i++)if(overlap(rect,bodies[i],1)){bodyHits.push(i);break;}for(let i=0;i<blocked.length;i++)if(overlap(rect,blocked[i],1)){hudHits.push(i);break;}
    candidates.push({...rect,inside,bodyHits,hudHits,centerRank:Math.abs(dx)<=.500001?0:1,cost:Math.hypot(dx,rect.y+h-(b.y-gap))});
   }
   const domain=candidates.filter(r=>r.inside&&!r.bodyHits.length&&!r.hudHits.length).sort((a,b)=>a.centerRank-b.centerRank||(a.slot===q.previousSlot?-1:b.slot===q.previousSlot?1:0)||a.cost-b.cost||a.slot-b.slot);
   return {...q,candidates,domain};
  });
  let cacheHit=false,nodes=0,timedOut=false,components=0,solved=new Map();
  if(!cacheHit){
   // Domain-overlap graph restricts search to interacting groups; body/HUD
   // impossibility is known before search and cannot be fixed by reordering.
   const active=all.map((q,i)=>q.domain.length?i:-1).filter(i=>i>=0),adj=new Map(active.map(i=>[i,[]]));
   for(let a=0;a<active.length;a++)for(let b=a+1;b<active.length;b++){const i=active[a],j=active[b];if(all[i].domain.some(x=>all[j].domain.some(y=>overlap(x,y,gap/2)))){adj.get(i).push(j);adj.get(j).push(i);}}
   const seen=new Set(),deadline=performance.now()+2.5;
   for(const seed of active){if(seen.has(seed))continue;const ids=[],todo=[seed];seen.add(seed);while(todo.length){const i=todo.pop();ids.push(i);for(const j of adj.get(i))if(!seen.has(j)){seen.add(j);todo.push(j);}}components++;
    // Greedy supplies a valid starting assignment; bounded search may displace
    // an earlier group to fit later ones. No missing HP is suppressed.
    let best=new Map(),bestScore=-1;const weight=i=>all[i].priority*100+1;
    for(const i of ids.sort((a,b)=>all[b].priority-all[a].priority||a-b)){const r=all[i].domain.find(r=>![...best.values()].some(x=>overlap(r,x,gap/2)));if(r)best.set(i,r);}bestScore=[...best.keys()].reduce((n,i)=>n+weight(i),0);
    const fullScore=ids.reduce((n,i)=>n+weight(i),0),partial=new Map();
    function search(rem,score){if(score>bestScore){bestScore=score;best=new Map(partial);}if(bestScore===fullScore)return;if(++nodes>4096||performance.now()>deadline){timedOut=true;return;}if(score+rem.reduce((n,i)=>n+weight(i),0)<=bestScore)return;
     let pick=-1,opts=null;for(const i of rem){const d=all[i].domain.filter(r=>![...partial.values()].some(x=>overlap(r,x,gap/2)));if(opts===null||d.length<opts.length||(d.length===opts.length&&all[i].priority>all[pick].priority)){pick=i;opts=d;}}
     if(pick<0)return;const next=rem.filter(i=>i!==pick);for(const r of opts){partial.set(pick,r);search(next,score+weight(pick));partial.delete(pick);if(bestScore===fullScore||timedOut)return;}search(next,score);
    }
    if(bestScore<fullScore)search(ids,0);for(const [i,r]of best)solved.set(i,r);
   }

  }
  // Unavoidable items remain visible nearby. Prefer minimum overlap without
  // sacrificing already placed labels; every residual is auditable.
  const used=[...solved.values()];for(let i=0;i<all.length;i++)if(!solved.has(i)){const q=all[i];const score=r=>bodies.reduce((n,b)=>n+area(r,b,1),0)+blocked.reduce((n,b)=>n+area(r,b,1)*8,0)+used.reduce((n,b)=>n+area(r,b,gap/2)*1000,0);let options=q.candidates.filter(r=>r.inside);if(!options.length)options=q.candidates;const closest=Math.min(...options.map(r=>r.cost));options=options.filter(r=>r.cost<=closest+16);options.sort((a,b)=>score(a)-score(b)||a.cost-b.cost||a.slot-b.slot);const r=options[0];solved.set(i,r);used.push(r);}
  const result=all.map((q,i)=>{const chosen=solved.get(i),{x,y,w,h,slot}=chosen,rect={x,y,w,h,slot};const conflicts=all.map((_,j)=>j!==i&&overlap(rect,solved.get(j),gap/2)?j:-1).filter(j=>j>=0),staticArea=bodies.reduce((n,b)=>n+area(rect,b,1),0),labelArea=conflicts.reduce((n,j)=>n+area(rect,solved.get(j),gap/2),0),unresolved=!chosen.inside||chosen.hudHits.length>0||staticArea>0||labelArea>0;
   return {...q,rect,slot,unresolved,conflictArea:staticArea+labelArea,displacement:chosen.cost,reason:!q.domain.length?'no-body-and-HUD-free-nearby-slot':unresolved?(timedOut?'bounded-search-incomplete-or-fallback-overlap':'group-conflict-or-fallback-overlap'):null,domainCount:q.domain.length,blockingBodies:chosen.bodyHits,conflictingGroups:conflicts.map(j=>all[j].stableId??all[j].index)};
  }).sort((a,b)=>a.index-b.index);
  layoutCache.set(cacheKey,{result:result.map(q=>({...q,rect:{...q.rect}})),origin:{x:origin.x,y:origin.y}});if(layoutCache.size>24)layoutCache.delete(layoutCache.keys().next().value);
  place.last={ms:performance.now()-started,nodes,components,timedOut,cacheHit,groups:all.length};return result;
 }
 root.R46HealthGeometry={place,overlap};
 root.installHealthLayoutR46=function({g,T,win,preview,bounds,spritePaths}){
  const byImage=new WeakMap(),seen=new WeakSet(),measured=new WeakMap(),proxies=new WeakMap(),lastSlots=new WeakMap(),ids=new WeakMap();let nextId=1;
  const audit={registered:0,missingImages:[],missingImageOccurrences:0,frames:0,last:[],unresolved:0,customCaptures:{},scope:'R48 native HP plus exact stone/mammoth/slime painter replay; possession native dual-bar/loss replay'};
  function scan(value,depth=0){if(!value||typeof value!=='object'||seen.has(value)||depth>4)return;seen.add(value);if(value instanceof Map){for(const[k,im]of value){if(typeof k==='string'&&bounds[k]&&im&&typeof im==='object'){byImage.set(im,{path:k,box:bounds[k]});audit.registered++;}}return;}if(Array.isArray(value)){value.forEach(x=>scan(x,depth+1));return;}for(const[k,v]of Object.entries(value))if(!['game','runtime','audit','log'].includes(k))scan(v,depth+1);}
  scan(preview);
  // Base fallback images are arrays rather than filename maps.
  for(const[k,ims]of Object.entries(preview.buildings?.imgs||{}))ims.forEach((im,i)=>{const p=root.BUILDING_MANIFEST[k]?.[i]?.file;if(bounds[p])byImage.set(im,{path:p,box:bounds[p]})});
  for(const z of preview.approvedWallsR43?.manifest||[]){const im=preview.approvedWallsR43.images.get(z.level);if(im&&bounds[z.file])byImage.set(im,{path:z.file,box:bounds[z.file]})}
  const escapeState=new Map(),centerHistory=new WeakMap(),verticalHistory=new WeakMap();
  const combatBodies=new WeakMap(),combatOffsets=new WeakMap(),combatOrder=new WeakMap(),combatTarget=new WeakMap();let combatSerial=1,slimeBarTemplate=null;
  const supportEffects=new Set(Object.values(preview.supportV20?.manifest?.layers||{}).flatMap(v=>v.files||[]));
  const cachedGeometry=new WeakMap();let tileScope=0,tileCapture=null;
  const isCement=b=>b.mammothPetrifyLeftBN>0;
  const visualLevel=b=>b.visualLevel?.()??b.level;
  const cacheValid=(b,v)=>v.x===b.x&&v.y===b.y&&v.level===visualLevel(b)&&v.kind===b.airDefenseKindBN&&v.cement===isCement(b)&&v.tiles===g.buildingTileState200;
  let pendingLabelEntity=null;let current=null,frameBodies=new Map(),queue=[],captions=new Map(),drawing=false,replayingCaption=false;
  function include(entity,c,args){
   const im=args[0],building=(T.Building&&entity instanceof T.Building)||(T.TrollBase&&entity instanceof T.TrollBase);
   const path=building?spritePaths?.get(im):null,meta=byImage.get(im)||(bounds[path]?{path,box:bounds[path]}:null);if(!meta)return;
   if(supportEffects.has(meta.path))return;
   if(/(?:effect-|\/effects\/|glow|\/flow|projectile|flash|flight-)/.test(meta.path))return;
   const [iw,ih,l,t,r,b]=meta.box;let sx=0,sy=0,sw=iw,sh=ih,dx,dy,dw,dh;
   if(args.length===3){[dx,dy]=args.slice(1);dw=iw;dh=ih;}else if(args.length===5)[dx,dy,dw,dh]=args.slice(1);else [sx,sy,sw,sh,dx,dy,dw,dh]=args.slice(1);
   const x0=dx+(Math.max(l,sx)-sx)*dw/sw,y0=dy+(Math.max(t,sy)-sy)*dh/sh,x1=dx+(Math.min(r,sx+sw)-sx)*dw/sw,y1=dy+(Math.min(b,sy+sh)-sy)*dh/sh;
   if(x1<=x0||y1<=y0)return;
   const m=c.getTransform();
   if(tileCapture){
    const q=tileCapture.base,det=q.a*q.d-q.b*q.c;
    if(!Number.isFinite(det)||Math.abs(det)<1e-10)return;
    const inv=[q.d/det,-q.b/det,-q.c/det,q.a/det],ex=m.e-q.e,fy=m.f-q.f;
    // Convert the tile painter's backing-canvas pixels to its input world
    // coordinates; never retain a stale screen-space rectangle.
    const world={a:inv[0]*m.a+inv[2]*m.b,b:inv[1]*m.a+inv[3]*m.b,c:inv[0]*m.c+inv[2]*m.d,d:inv[1]*m.c+inv[3]*m.d,e:inv[0]*ex+inv[2]*fy,f:inv[1]*ex+inv[3]*fy};
    tileCapture.body=unionBox(tileCapture.body,boxAt(world,x0,y0,x1,y1));
   }else{
    const box=unionBox(frameBodies.get(entity),boxAt(m,x0,y0,x1,y1));
    frameBodies.set(entity,box);measured.set(entity,box);
   }
  }
  function boxAt(m,x0,y0,x1,y1){
   const px=m.a*x0+m.c*y0+m.e,py=m.b*x0+m.d*y0+m.f;
   const ax=m.a*(x1-x0),bx=m.b*(x1-x0),cx=m.c*(y1-y0),dx=m.d*(y1-y0);
   return{x:px+Math.min(0,ax)+Math.min(0,cx),y:py+Math.min(0,bx)+Math.min(0,dx),w:Math.abs(ax)+Math.abs(cx),h:Math.abs(bx)+Math.abs(dx)};
  }
  function unionBox(old,box){
   if(!old)return box;const x=Math.min(old.x,box.x),y=Math.min(old.y,box.y);
   return {x,y,w:Math.max(old.x+old.w,box.x+box.w)-x,h:Math.max(old.y+old.h,box.y+box.h)-y};
  }
  // On builds using tile caching, observe only real tile paints, not a
  // second draw. Reproject their prior measured bounds for cache-hit frames.
  const art=win.woodlandArt;
  if(art&&typeof art.building==='function'&&typeof g.drawBuildingBodies==='function'){
   const nativeTiles=g.drawBuildingBodies;
   g.drawBuildingBodies=function(...a){tileScope++;try{return nativeTiles.apply(this,a)}finally{tileScope--}};
   const nativeArt=art.building;
   art.building=function(c,b,...a){
    if(!drawing||!tileScope||!b)return nativeArt.call(this,c,b,...a);
    const prior=cachedGeometry.get(b);
    if(prior&&cacheValid(b,prior))return nativeArt.call(this,c,b,...a);
    const before=tileCapture,entity=current;
    const capture={base:c.getTransform(),body:null};
    tileCapture=capture;current=b;
    try{return nativeArt.call(this,proxy(c),b,...a)}
    finally{
     tileCapture=before;current=entity;
     if(capture.body)cachedGeometry.set(b,{body:capture.body,x:b.x,y:b.y,level:visualLevel(b),kind:b.airDefenseKindBN,cement:isCement(b),tiles:g.buildingTileState200});
    }
   };
  }
  const proxyInstances=new WeakSet();
  function proxy(c){
   if(proxyInstances.has(c))return c;if(proxies.has(c))return proxies.get(c);
   // Native flash/outline painters temporarily replace drawImage. Keep those
   // replacements on this proxy, not its underlying context, to prevent a
   // saved wrapper calling itself through c.drawImage.
   let localDraw=null;const draw=(...a)=>{if(current&&drawing)include(current,c,a);return c.drawImage(...a)};
   const p=new Proxy(c,{get(c,k){if(k==='drawImage')return localDraw||draw;const v=Reflect.get(c,k,c);return typeof v==='function'?v.bind(c):v;},set(c,k,v){if(k==='drawImage'){localDraw=v===draw?null:v;return true;}return Reflect.set(c,k,v,c)}});
   proxies.set(c,p);proxyInstances.add(p);return p;
  }

  const wrapped=new Set();for(const name of ["Building","TrollBase","Player","Ally","Troll","Hound","MiniTroll","Tank","Robot","Peasant"]){const C=T[name];const proto=C?.prototype;if(!proto||wrapped.has(proto)||typeof proto.draw!=='function')continue;wrapped.add(proto);const old=proto.draw;proto.draw=function(c,...a){const previous=current;current=this;try{return old.call(this,proxy(c),...a)}finally{current=previous}};}
  function add(c,entity,x,y,w,h,ratio,color){if(!drawing||!entity)return false;const m=c.getTransform(),scale=Math.hypot(m.a,m.b),body=frameBodies.get(entity);if(!body)return false;const selected=entity===g.selectedBuilding;if(!ids.has(entity))ids.set(entity,nextId++);queue.push({stableId:ids.get(entity),entity,body,w:(w+4)*scale,h:(h+4)*scale,innerW:w*scale,innerH:h*scale,border:2*scale,scale,matrix:{a:m.a,d:m.d,e:m.e,f:m.f},ratio,color,selected,previousSlot:lastSlots.get(entity),anchorScreenX:m.a*entity.x+m.c*entity.y+m.e,kind:entity.type||entity.constructor?.name||'unit'});return true;}
  // Capture the already-visible native painter; change only its final translation.
  // Original guards, widths, fill rounding, colors and values remain at call sites.
  function custom(c,entity,rect,ratio,kind,draw,attachments=[]){
   if(!drawing||!entity||!frameBodies.has(entity))return false;
   const m=c.getTransform(),scale=Math.hypot(m.a,m.b);
   // Unsupported rotation/shear keeps the native painter in place, never drops it.
   if(!(scale>0)||Math.abs(m.b)>1e-8||Math.abs(m.c)>1e-8||m.a<=0||m.d<=0||Math.abs(m.a-m.d)>1e-8)return false;
   if(!ids.has(entity))ids.set(entity,nextId++);
   const state={};for(const k of ['globalAlpha','globalCompositeOperation','shadowColor','shadowBlur','shadowOffsetX','shadowOffsetY','filter'])if(k in c)state[k]=c[k];
   queue.push({stableId:ids.get(entity),entity,body:frameBodies.get(entity),w:rect.w*scale,h:rect.h*scale,scale,matrix:{a:m.a,d:m.d,e:m.e,f:m.f},ratio,kind,anchorScreenX:m.a*entity.x+m.c*entity.y+m.e,selected:entity===g.selectedBuilding||entity===g.ghostElfAPI?.host,previousSlot:lastSlots.get(entity),custom:{c,m,rect:{...rect},state,draw,attachments}});
   audit.customCaptures[kind]=(audit.customCaptures[kind]||0)+1;return true;
  }
  const oldStatus=g.drawBuildingStatus;g.drawBuildingStatus=function(c,x,y,w,h,z){
   if(!drawing)return oldStatus.call(this,c,x,y,w,h,z);this.drawBuildingCaptionsBN(c,x,y,w,h);
   let list=this.buildings.filter(b=>!b.dead&&b.x>x-160&&b.x<x+w+160&&b.y>y-160&&b.y<y+h+160);
   if(list.length>=40&&(z<1||this.hounds.length>=72))list=list.filter(b=>b===this.selectedBuilding||b.hp<b.maxHp||Math.hypot(b.x-this.player.x,b.y-this.player.y)<180);
   for(const b of list){
    if(!frameBodies.has(b)){const v=cachedGeometry.get(b);if(v&&cacheValid(b,v)){const q=v.body;frameBodies.set(b,boxAt(c.getTransform(),q.x,q.y,q.x+q.w,q.y+q.h));}}
    const ratio=b.hp/b.maxHp,col=ratio>.5?'#4CAF50':ratio>.25?'#FF9800':'#F44336';if(!add(c,b,b.x-30,b.y-b.radius-16,b.type==='wall'?48:60,7,ratio,col)){audit.missingImageOccurrences++;if(audit.missingImages.length<128){const tag=b.type+':'+b.level;if(!audit.missingImages.includes(tag))audit.missingImages.push(tag);}const old=current;current=null;try{win.healthBarLayoutR46.fallback?.(c,b)}finally{current=old}}}
  };
  function captureCaption(c,entity,baseline,draw,width,height,above,key){
   if(!drawing||replayingCaption||!entity)return false;
   const m=c.getTransform(),x=entity.x,y=baseline,pts=[[x-width/2,y-above],[x+width/2,y-above],[x-width/2,y-above+height],[x+width/2,y-above+height]].map(([x,y])=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}));
   const box={x:Math.min(...pts.map(p=>p.x)),y:Math.min(...pts.map(p=>p.y))};box.w=Math.max(...pts.map(p=>p.x))-box.x;box.h=Math.max(...pts.map(p=>p.y))-box.y;
   let list=captions.get(entity);if(!list)captions.set(entity,list=new Map());list.set(key,{c,m,draw,box});return true;
  }
  // R67 cluster experiment: membership and persistent ordering use native world
  // positions/targets, never viewport/HUD or camera zoom. No entity is moved.
  function stackCombat(rows){
   const now=g.supportTime||0, gap=2, maxLift=112, speed=180;
   const active=(g.hounds||[]).filter(a=>!a.dead&&a.hp>0&&a.soloSlime);
   for(const a of active)if(!combatOrder.has(a))combatOrder.set(a,combatSerial++);
   for(const q of rows){const m=q.matrix;if(!m||m.a<=0||m.d<=0)continue;
    combatBodies.set(q.entity,{atX:q.entity.x,atY:q.entity.y,body:{x:(q.body.x-m.e)/m.a,y:(q.body.y-m.f)/m.d,w:q.body.w/m.a,h:q.body.h/m.d},bar:{x:(q.rect.x-m.e)/m.a,y:(q.rect.y-m.f)/m.d,w:q.rect.w/m.a,h:q.rect.h/m.d}});
   }
   for(const q of rows)if(q.kind==='slime'&&!slimeBarTemplate){const z=combatBodies.get(q.entity);if(z)slimeBarTemplate={x:z.bar.x-q.entity.x,y:z.bar.y-q.entity.y,w:z.bar.w,h:z.bar.h};}
   const currentBox=a=>{const z=combatBodies.get(a);if(z){const dx=a.x-z.atX,dy=a.y-z.atY;return {body:{...z.body,x:z.body.x+dx,y:z.body.y+dy},bar:{...z.bar,x:z.bar.x+dx,y:z.bar.y+dy}};}if(a.soloSlime&&slimeBarTemplate)return {bar:{...slimeBarTemplate,x:a.x+slimeBarTemplate.x,y:a.y+slimeBarTemplate.y}};};
   const members=new Map();
   for(const a of active){let t=a.slimeCombatTarget539||a.target;
    const near=b=>b&&!b.dead&&g.buildings.includes(b)&&Math.hypot(a.x-b.x,a.y-b.y)<=(b.radius||30)+88;
    if(!near(t))t=combatTarget.get(a);if(!near(t)){combatTarget.delete(a);continue;}combatTarget.set(a,t);
    let list=members.get(t);if(!list)members.set(t,list=[]);list.push(a);
   }
   const goals=new Map();
   for(const [target,all]of members){
    // Partition even a shared target by actual world-space proximity.
    const unseen=new Set(all);while(unseen.size){const seed=unseen.values().next().value,list=[seed];unseen.delete(seed);
     for(let i=0;i<list.length;i++)for(const b of unseen)if(Math.hypot(list[i].x-b.x,list[i].y-b.y)<=64){list.push(b);unseen.delete(b)}
     if(list.length<2||list.length>8)continue;
     list.sort((a,b)=>combatOrder.get(a)-combatOrder.get(b));
     const known=list.map(a=>({a,z:currentBox(a)}));if(known.some(v=>!v.z))continue;
     const obstacle=currentBox(target);if(!obstacle)continue;
     let next=Infinity,planned=[];
     for(let i=known.length-1;i>=0;i--){const {a,z}=known[i],r=z.bar;let y=Math.min(r.y,next-r.h-gap);
      for(const o of [obstacle.body,obstacle.bar])if(r.x<o.x+o.w+32&&r.x+r.w>o.x-32&&y+r.h>o.y-gap&&y<o.y+o.h+gap)y=o.y-r.h-gap;
      const lift=r.y-y;planned.push({a,lift,y});next=y;
     }
     // No unbounded rails: retain original attachment and expose the failure.
     if(planned.some(v=>v.lift>maxLift))continue;
     for(const v of planned)goals.set(v.a,{lift:v.lift,count:list.length,target});
    }
   }
   for(const q of rows){if(q.kind!=='slime')continue;const goal=goals.get(q.entity),old=combatOffsets.get(q.entity),desired=goal?.lift||0;
    let lift=desired;
    if(old){const dt=Math.max(0,Math.min(50,now-old.at)),step=speed*dt/1000;lift=old.lift+Math.max(-step,Math.min(step,desired-old.lift));}
    combatOffsets.set(q.entity,{lift,at:now});q.rect.y-=lift*q.scale;
    q.combatStack={liftWorld:lift,goalWorld:desired,groupSize:goal?.count||0,transition:Math.abs(lift-desired)>.01};
    if(lift)q.reason='world-combat-stack';
   }
  }
  const wallBarLatchesR73=new WeakMap();
  // This runs after actor body collection, and after the ordinary bar layout.
  // Coordinates are current painted geometry; the deadline is game time, not
  // camera state. No bar is hidden, scaled, or added and x never changes.
  function resolveWallBarOverlapR73(rows){
   if(!win.wallDepthR73)return;
   const now=g.supportTime||0, busyWalls=[];
   const clash=(a,b)=>a.x<b.x+b.w-1e-7&&b.x<a.x+a.w-1e-7&&a.y<b.y+b.h-1e-7&&b.y<a.y+a.h-1e-7;
   const sharedCaptionBoxes=[];
   for(const [entity,list]of captions)for(const v of list.values())sharedCaptionBoxes.push({entity,box:v.box});
   for(const q of rows){
    if(q.kind!=='wall')continue;
    const attacks=win.wallDepthR73.backAttackers(q.entity);
    const old=wallBarLatchesR73.get(q.entity);
    if(!attacks?.size&&!old)continue;
    const actualBar={x:q.rect.x+(q.rect.w-q.barW)/2,y:q.rect.y+q.head,w:q.barW,h:q.barH};
    const hit=attacks&&[...attacks].some(a=>frameBodies.has(a)&&clash(actualBar,frameBodies.get(a)));
    if(hit)wallBarLatchesR73.set(q.entity,{until:now+400});
    else if(!old||now>=old.until){wallBarLatchesR73.delete(q.entity);continue;}
    const alternate={...q.rect,y:q.body.y+q.body.h+4*q.scale};
    const clean=!rows.some(v=>v!==q&&clash(alternate,v.rect))&&
     ![...frameBodies].some(([e,box])=>e!==q.entity&&clash(alternate,box))&&
     !sharedCaptionBoxes.some(({entity,box})=>entity!==q.entity&&clash(alternate,box));
    if(clean){q.rect=alternate;q.reason='wall-below-back-attack';}
    else if(hit){busyWalls.push(q);q.reason='wall-above-visible-priority';}
   }
   // If both near-wall slots are occupied, don't hunt for a detached empty
   // spot: keep the above slot and paint this wall's native bar late instead.
   for(const q of busyWalls)q.wallBarPriorityR73=true;
  }
  const api={audit,custom,begin(){pendingLabelEntity=null;drawing=!api.disabled;frameBodies=new Map();queue=[];captions=new Map();},caption(c,entity,baseline,draw,label,backplateWidth=86){let width=backplateWidth;if(label){c.save();c.font='bold 11.5px sans-serif';width=Math.max(width,Math.min(78,c.measureText(label).width)+1.45);c.restore();}return captureCaption(c,entity,baseline,draw,width,20,13,'building-name');},nativeLabel(c,x,y,w,h,above,draw,key){const entity=current||pendingLabelEntity;if(!entity||Math.abs(entity.x-x)>1e-5)return false;if(!current)pendingLabelEntity=null;return captureCaption(c,entity,y,draw,w,h,above,key);},capture(c,x,y,w,h,ratio,color){if(!current||Math.abs(ratio-current.hp/current.maxHp)>1e-7||!/^#(?:4CAF50|F44336|FF9800|88BE69|E53935|FFEB3B|B71C1C)$/i.test(color))return false;return add(c,current,x,y,w,h,ratio,color);},boss(c,b,x,y,w,h,ratio,color){pendingLabelEntity=b;return add(c,b,x,y,w,h,ratio,color)},flush(c){
   if(!drawing)return;const started=performance.now();drawing=false;const S=g.uiSafeRect396();c.save();g.displayTransform398(c);const m=c.getTransform();c.restore();const rect=r=>{const pts=[[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]].map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]);const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return{x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}};
   // The original viewport/HUD geometry is authoritative, including rotation and safe areas.
   const safe=rect(S),top=g.topHudLayout().bottom,blocked=[rect({x:S.x,y:S.y,w:S.w,h:Math.max(0,top-S.y)+8}),rect(g.getMinimapRect())];
   for(const b of g.buttons||[])if(b.visible!==false&&(!b.scene||b.scene.includes(g.state))&&b.w>0&&b.h>0)blocked.push(rect(b));
   const bodies=[...frameBodies.values()];
   const grouped=queue.map(q=>{const list=[...(captions.get(q.entity)?.values()||[])];let captionBox=null;if(list.length){const x=Math.min(...list.map(c=>c.box.x)),y=Math.min(...list.map(c=>c.box.y));captionBox={x,y,w:Math.max(...list.map(c=>c.box.x+c.box.w))-x,h:Math.max(...list.map(c=>c.box.y+c.box.h))-y};}const head=captionBox?captionBox.h+3*q.scale:0;return {...q,barW:q.w,barH:q.h,w:Math.max(q.w,captionBox?.w||0),h:q.h+head,head,captionBox,captionList:list}});
   // Captions without a native visible bar remain visible and participate as obstacles.
   // Unpaired native labels are replayed unchanged; they are not HUD clipping masks.
   // R67: current painted body owns horizontal center. Ordinary bars remain fixed.
   // Only bounded native combat clusters may stack vertically in world space.
   const result=grouped.map(q=>({...q,rect:{x:q.body.x+(q.body.w-q.w)/2,y:q.body.y-4*q.scale-q.h,w:q.w,h:q.h},slot:0,unresolved:false,reason:'body-fixed'}));
   stackCombat(result);
   resolveWallBarOverlapR73(result);
   // Fixed attachment remains authoritative. Only overlapping paint order changes:
   // full HP first, injured next, current player threats next, selected last.
   // Do not suppress a bar, resize it, or introduce camera-dependent positions.
   const priority=q=>q.selected?4:q.wallBarPriorityR73?3:(q.entity?.target===g.player||q.entity?.slimeCombatTarget539===g.player)?2:q.ratio<1?1:0;
   result.sort((a,b)=>priority(a)-priority(b)||a.stableId-b.stableId);
   audit.paintPriority=result.map(q=>({stableId:q.stableId,priority:priority(q)}));
   c.save();c.setTransform(1,0,0,1,0,0);
   // Preserve world-relative ownership at screen/HUD edges; clip, never relocate.
   c.beginPath();c.rect(safe.x,safe.y,safe.w,safe.h);c.clip();
   for(const h of blocked){c.beginPath();c.rect(safe.x,safe.y,safe.w,safe.h);c.rect(h.x,h.y,h.w,h.h);c.clip('evenodd');}
   audit.rail={disabledBy:'R67 fixed attachment'};
   const renderedCaptions=new Set();
   function replay(cap,dx=0,dy=0){c.save();c.setTransform(cap.m.a,cap.m.b,cap.m.c,cap.m.d,cap.m.e+dx,cap.m.f+dy);replayingCaption=true;try{cap.draw()}finally{replayingCaption=false;c.restore()}}
   for(const q of result){const group=q.rect,r={x:group.x+(group.w-q.barW)/2,y:group.y+q.head,w:q.barW,h:q.barH};q.groupRect=group;q.rect=r;q.centerDelta=r.x+r.w/2-q.body.x-q.body.w/2;q.anchorDelta=q.anchorScreenX-q.body.x-q.body.w/2;lastSlots.set(q.entity,q.slot);
    if(q.captionBox){const cap=q.captionBox,dx=group.x+group.w/2-(cap.x+cap.w/2),dy=group.y-cap.y;q.captionRects=q.captionList.map(x=>({...x.box,x:x.box.x+dx,y:x.box.y+dy}));for(const cap of q.captionList)replay(cap,dx,dy);renderedCaptions.add(q.entity)}
    if(q.custom){const v=q.custom,dx=r.x-(v.m.a*v.rect.x+v.m.e),dy=r.y-(v.m.d*v.rect.y+v.m.f);v.c.save();v.c.setTransform(v.m.a,v.m.b,v.m.c,v.m.d,v.m.e+dx,v.m.f+dy);Object.assign(v.c,v.state);try{v.draw()}finally{v.c.restore()}
     // Loss text moves independently: never displace the native paired bars
     // merely because a temporary damage readout appears or changes digits.
     q.attachmentRects=[];for(const part of v.attachments||[]){const a=part.rect,w=a.w*q.scale,h=a.h*q.scale;
      const native={x:v.m.a*a.x+v.m.e+dx,y:v.m.d*a.y+v.m.f+dy,w,h};
      const chosen=native;const inside=t=>true,hits=t=>0;
      q.attachmentRects.push({...chosen,unresolved:!inside(chosen)||hits(chosen)>0});
      v.c.save();v.c.setTransform(v.m.a,v.m.b,v.m.c,v.m.d,v.m.e+chosen.x-(v.m.a*a.x+v.m.e),v.m.f+chosen.y-(v.m.d*a.y+v.m.f));Object.assign(v.c,v.state);try{part.draw()}finally{v.c.restore()}
     }continue;}
    c.globalAlpha=1;c.fillStyle='#212121';c.fillRect(r.x,r.y,r.w,r.h);c.fillStyle='#3E3E3E';c.fillRect(r.x+q.border,r.y+q.border,q.innerW,q.innerH);c.fillStyle=q.color;c.fillRect(r.x+q.border,r.y+q.border,Math.max(0,Math.round(q.innerW/q.scale*q.ratio))*q.scale,q.innerH);
   }
   for(const [entity,list]of captions)if(!renderedCaptions.has(entity))for(const cap of list.values())replay(cap);
   c.restore();audit.layoutMs=performance.now()-started;audit.solver={mode:'body-fixed-world-combat-stack',groups:result.length,stacked:result.filter(q=>q.combatStack?.liftWorld>0).length};audit.layoutInput={items:grouped.map(({stableId,kind,body,w,h,ratio,selected,previousSlot})=>({stableId,kind,body,w,h,ratio,selected,previousSlot})),bodies,safe,blocked,gap:4*Math.hypot(m.a,m.b)};audit.frames++;audit.unresolved=result.filter(x=>x.unresolved).length;audit.last=result.map(({stableId,kind,body,rect,centerDelta,anchorDelta,centerReturn,verticalHold,r57,groupRect,captionRects,attachmentRects,ratio,combatStack,unresolved,slot,displacement,conflictArea,reason,domainCount,blockingBodies,conflictingGroups})=>({stableId,kind,body,rect,centerDelta,anchorDelta,centerReturn,verticalHold,r57,groupRect,captionRects,attachmentRects,ratio,combatStack,unresolved,slot,displacement,conflictArea,reason,domainCount,blockingBodies,conflictingGroups}));
  },fallback(c,b){const w=b.type==='wall'?48:60,x=b.x-w/2,y=b.y-b.radius-16,r=b.hp/b.maxHp;c.save();c.fillStyle='#212121';c.fillRect(x-2,y-2,w+4,11);c.fillStyle='#3e3e3e';c.fillRect(x,y,w,7);c.fillStyle=r>.5?'#4CAF50':r>.25?'#FF9800':'#F44336';c.fillRect(x,y,Math.max(0,Math.min(1,r))*w,7);c.restore();}};
  win.healthBarLayoutR46=api;return api;
 };
})(typeof window==='undefined'?globalThis:window);
