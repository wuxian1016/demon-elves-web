const M=window.BUILDING_MANIFEST,first=Object.fromEntries(window.BUILDING_SCALE.map(x=>[x.key,x]));
window.installBuildings=async function(x){
 const {g,win,T}=x,art=win.woodlandArt;
 win.batTowerVisualBN?.install(art);
 const oldLayout=art.buildingLayout.bind(art),oldBody=art.building,oldBase=art.demonBase,oldCatalog=art.catalogThumbnailBN,oldDraw=T.Building.prototype.draw,oldTiles=g.drawBuildingBodies;
 const imgs={};for(const [key,rows] of Object.entries(M))imgs[key]=await Promise.all(rows.map(r=>loadSprite(r.file)));
 const log={draws:0,oldBodyCalls:0,emptyFrames:0,keys:{},dimensions:[],levelHolds:{}};
 function key(b){return b.airDefenseKindBN==='antiAir'?'anti':b.airDefenseKindBN==='net'?'net':b.type;}
 function choose(b,k=key(b)){const lv=Math.max(1,Math.floor(b.level||1)),idx=Math.min(imgs[k].length,lv)-1;if(lv>imgs[k].length)log.levelHolds[k+':'+lv]=imgs[k].length;return {im:imgs[k][idx],level:idx+1,key:k};}
 const scaleCurvesR42={"altar":[92.3249,102.0191,107.6301,111.0743,114.6286,118.2968,122.0823],"anti":[103.3825,109.1539,115.1573,120.157,124.002,127.9701,132.0651],"cannonTower":[103.7534,109.4598,115.4801,119.4438,126.8548,133.2041,137.4666],"exchange":[73.8222,79.7844,84.7452],"goldMine":[94.9137,104.8796,111.81,115.3879,119.0803],"house":[135.4428,149.6642,162.3666],"houseForPeasants":[90.0368,94.9888,100.2132,103.4201,106.7295],"iceTower":[92.4923,100.6378,106.1729,109.5704,114.3682,118.028,121.8049],"manaTower":[96.0544,105.0929,110.873,114.4209,118.0824,124.3157,128.2938],"net":[97.3946,102.7513,108.4026,111.8715,116.6475,120.3802,124.2324],"repairShop":[83.6491,91.3212,96.3439],"tower":[86.452,91.2069,96.2233,102.6702,105.9557,109.3463,112.8453],"warehouse":[91.3517,96.376,101.6767],"watchtower":[85.5789,94.3783,99.5691,106.2402,109.6399,115.7411,119.4449]};
 win.buildingVisualScaleR42=(b,box,fallback)=>{
  const k=key(b),row=scaleCurvesR42[k],level=Math.max(1,Math.floor(b.level||1)),pw=box[2]-box[0],ph=box[3]-box[1];
  if(k==='wall')return ([105,109,111,114,116,119,121,124,126,128,130,132,134][Math.min(13,level)-1])/pw;
  if(level===1||!row||pw<=0||ph<=0)return fallback;
  return (k==='cannonTower'?(level===6?.955:level===5?0.9583:level===4?0.9645:level===3?0.9673:1):k==='tower'&&level===6?1.08:1)*row[Math.min(row.length,level)-1]/Math.sqrt(pw*ph);
 };
 function dimensions(b,k,im){
  if(k==='castle'){const oldW=280+(b.level-1)*16;return {w:oldW,h:oldW*im.height/im.width,drop:55};}
  const native=oldLayout(b),ref=first[k];
  if(!native||!ref)throw Error('missing native dimensions '+k);
  // One uniform sprite fit, original world anchor and native display envelope. Never touch layout or picking.
  const capW=b.level===1?ref.w:(native.visibleW||native.w),capH=b.level===1?ref.h:(native.visibleH||native.h);
  const fit=Math.min(capW/im.width,capH/im.height),s=b.level>1?win.buildingVisualScaleR42(b,[0,0,im.width,im.height],fit):fit;
  return {w:im.width*s,h:im.height*s,drop:26};
 }
 function paint(c,b,k=key(b)){
  if(!imgs[k])throw Error('unmapped building '+k);
  const wall=k==='wall'&&win.approvedWallArtR43?.paint(c,b,{route:'body-fallback'});if(wall)return wall;const q=choose(b,k);const approved=win.confirmedNonDefenseArtR43?.paint(c,b,k,q.level,0,k==='castle'?'demon-base':'fallback-building');if(approved)return approved;const d=dimensions(b,k,q.im);if(!q.im.width){log.emptyFrames++;throw Error('empty '+k);}
  c.save();c.imageSmoothingEnabled=true;c.drawImage(q.im,b.x-d.w/2,b.y+d.drop-d.h,d.w,d.h);c.restore();
  log.draws++;log.keys[k]=(log.keys[k]||0)+1;
  return {top:b.y+d.drop-d.h};
 }
 art.building=paint;
 art.demonBase=(c,b)=>paint(c,b,'castle');
 art.catalogThumbnailBN=(c,type,px,py,w,h)=>{const k=type==='antiAirTowerBN'?'anti':type==='netTowerBN'?'net':type;const im=imgs[k]?.[0];if(!im)return false;const z=Math.min(w/im.width,h/im.height);c.drawImage(im,px+(w-im.width*z)/2,py+h-im.height*z,im.width*z,im.height*z);return true;};
 // Bypass static raster caches only; keep native map, HUD, picking and simulation. Existing status pass renders HP/captions.
 g.drawBuildingBodies=()=>false;
 T.Building.prototype.draw=function(c,time,cachedBody=false){if(this.dead)return;if(!cachedBody)paint(c,this);};
 return {log,paint,dimensions,imgs,restore(){art.building=oldBody;art.demonBase=oldBase;art.catalogThumbnailBN=oldCatalog;T.Building.prototype.draw=oldDraw;g.drawBuildingBodies=oldTiles;}};
}
