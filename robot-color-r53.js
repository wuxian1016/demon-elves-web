/* Local review only. Install AFTER recovered-roles and BEFORE visualsReady.
 * No actor, action, timing, source manifest or geometry changes. */
window.installRobotSideColorR53=async function({approved,manifest,load}){
 const staged=[];
 function fingerprint(im){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const p=x.getImageData(0,0,c.width,c.height).data;let h=2166136261;for(const b of p)h=Math.imul(h^b,16777619)>>>0;return h.toString(16).padStart(8,'0')}
 for(const e of manifest.entries){const old=approved.tunedSide.get(e.sourceKey);if(!old||old.width!==e.width||old.height!==e.height||fingerprint(old)!==e.expectedCalibratedRGBA)throw Error('R53 baseline divergence: '+e.sourceKey);}
 await Promise.all(manifest.entries.map(async e=>{const im=await load(e.file);if(im.width!==e.width||im.height!==e.height||fingerprint(im)!==e.candidateRGBA)throw Error('R53 candidate mismatch: '+e.file);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);staged.push([e.sourceKey,c]);}));
 const previous=new Map(staged.map(([key])=>[key,approved.tunedSide.get(key)]));
 for(const[key,im]of staged)approved.tunedSide.set(key,im);
 return{revision:manifest.revision,count:staged.length,restore(){for(const[key,im]of previous)approved.tunedSide.set(key,im)}};
};
