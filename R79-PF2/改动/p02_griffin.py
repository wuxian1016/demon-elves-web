# R79-PF2 patch 02: late griffin waves weaker (user 2026-12-03: 后期的狮鹫削弱一些，现在太强了没法防御). Wave 9 unchanged.
import sys; sys.path.insert(0, sys.argv[2]); import engine_patch as E
p = sys.argv[1]; s = E.load(p); M = 'network/griffin-wave.js'
s = E.replace_in(s, M, "const ROSTER_MAX=17;\nconst rosterCount=wave=>isWave(wave)?Math.min(ROSTER_MAX,5+2*((wave-9)/10)):0;",
"""const ROSTER_MAX=10;
// R79-PF2: one more griffin per lane every 10 waves (was two, cap 17). When the demon becomes the dragon the
// ground roster shrinks to 8 per lane; the air roster now shrinks with it (at most by half) instead of staying full.
const groundBase=wave=>require('./solo-wave-reward-progression').nativeCount(wave,0);
const rosterCount=(wave,ground)=>{if(!isWave(wave))return 0;const n=Math.min(ROSTER_MAX,5+(wave-9)/10),base=groundBase(wave);const shrink=Number.isFinite(ground)&&base>0&&ground<base?Math.max(.5,ground/base):1;return Math.max(1,Math.round(n*shrink));};
const lateDamage=h=>(h?.waveNumber||0)>=19?.75:1;""")
s = E.replace_in(s, M, "const birthHp=(wave,hp)=>wave===9?Math.round(hp*.65):hp;",
"const birthHp=(wave,hp)=>wave===9?Math.round(hp*.65):wave>=19?Math.round(hp*.75):hp;")
s = E.replace_in(s, M, "function strikeTick(g,h,b,ms,allowed){", "function strikeTick(g,h,b,ms,allowed,scale=1){")
s = E.replace_in(s, M, "const damage=g.ghostElfAPI?.attackValue(h,b)??h.getDamage();", "const damage=(g.ghostElfAPI?.attackValue(h,b)??h.getDamage())*scale;")
s = E.replace_in(s, M, "if(ghost){strikeTick(g,h,ghost,ms,()=>g.ghostStoneContactBN?.(h,63,true)===ghost);return;}",
"if(ghost){strikeTick(g,h,ghost,ms,()=>g.ghostStoneContactBN?.(h,63,true)===ghost,lateDamage(h));return;}")
s = E.replace_in(s, M, "if(cast){strikeTick(g,h,b,ms,()=>valid(g,cache,h,b)&&g.buildings.includes(b));return;}",
"if(cast){strikeTick(g,h,b,ms,()=>valid(g,cache,h,b)&&g.buildings.includes(b),lateDamage(h));return;}")
open(p, 'w', encoding='utf-8').write(s); print('griffin patched')
