// unpack.js <webdir> <outdir>: extracts every pack entry to outdir/<path>; reports overlaps with loose files
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const [web,out]=process.argv.slice(2);const m=JSON.parse(fs.readFileSync(path.join(web,'startup-manifest.json')));
const P=m.imagePacksR78;let n=0,loose=0,diff=0;const seen=new Map();
for(const p of P.packs){const buf=fs.readFileSync(path.join(web,p.path));const sha=crypto.createHash('sha256').update(buf).digest('hex');if(sha!==p.sha256)throw Error('sha mismatch '+p.path);
 for(const [f,o,l] of p.entries){if(seen.has(f))console.log('dup',f,seen.get(f),p.path);seen.set(f,p.path);const b=buf.subarray(o,o+l);const dst=path.join(out,f);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,b);n++;
  const lp=path.join(web,f);if(fs.existsSync(lp)){loose++;if(!fs.readFileSync(lp).equals(b))diff++;}}}
console.log('packs',P.packs.length,'entries',n,'alsoLoose',loose,'looseDiffer',diff,'keys',Object.keys(P));
