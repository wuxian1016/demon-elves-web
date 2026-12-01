// Visual-only adapter shared by the private web entry. All simulation methods remain original.
window.installWorldVisuals=async function({g,win,T}){
 const art=win.woodlandArt;
 const res={};for(const name of ['natural-mine-full','natural-mine-low','natural-mine-empty','tree-light','tree-dark','stump'])res[name]=await loadSprite('assets/resources/'+name+'.png');
 const resourceRoots={};for(const name of ['tree-light','tree-dark'])resourceRoots[name]=await loadSprite('assets/resource-root-alpha-r11/'+name+'.png');
 T.Building.prototype.draw=function(c,time,cached=false){if(!this.dead&&!cached)art.building(c,this)};
 const draw=(c,im,x,y,w,h)=>{const z=Math.min(w/im.width,h/im.height);c.drawImage(im,x-im.width*z/2,y-im.height*z,im.width*z,im.height*z);return true};
 art.tree=(c,t)=>{const n=Math.abs(Math.round(t.x*7+t.y*3)),size=t.isGuard?150+n%19:80+n%10;const eligible=!t.isGuard&&!t.dead&&(g.trees||[]).includes(t);return draw(c,(eligible?resourceRoots:res)[n%2?'tree-light':'tree-dark'],t.x,t.y+23,size,size*(t.isGuard?1.03:1.1))};
 const forestAudit={draws:0,source:'assets/resources/tree-light.png + tree-dark.png',positions:'native terrain chunk tree x/y/size unchanged'};
 win.__previewForestTree=(c,t)=>{const n=Math.abs(Math.round(t.x*7+t.y*3));forestAudit.draws++;return draw(c,res[n%2?'tree-light':'tree-dark'],t.x,t.y+14,t.size,t.size*1.03);};
 art.mine=(c,m)=>draw(c,res[m.gold<=0?'natural-mine-empty':m.gold/m.maxGold<=.4?'natural-mine-low':'natural-mine-full'],m.x,m.y+26,94,m.gold<=0?26:79);
 // Render exhausted resources in their actual dead state without touching harvest, respawn or collision.
 g.drawResourceBodies=function(c,x,y,w,h){const visible=o=>o.x>x-180&&o.x<x+w+180&&o.y>y-180&&o.y<y+h+180;for(const m of this.goldMines)if(visible(m)){if(m.dead)art.mine(c,m);else m.draw(c)}for(const t of [...this.guardTrees,...this.trees])if(visible(t)){if(t.dead)draw(c,res.stump,t.x,t.y+23,42,27);else t.draw(c,Date.now())}return true};
 return{forestAudit,soloPalette:'approved neutral originals',multiplayerPalette:'neutral; approved-v7 overlays flag cloth or solid marker',seatCount:6,seatSprites:0,resourceSprites:6,unmatchedSeats:'native solo slots beyond six use approved neutral skin',unchanged:['harvest','yield','dead','respawnTimer','radius','position']};
};
