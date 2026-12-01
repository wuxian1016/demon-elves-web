#!/usr/bin/env python3
"""R79-PF1 loader patch (loading-progress.js). Byte-identical delivery; changes only how bytes travel.
 1. base-path aware keys, so the build also works from a sub-path (e.g. GitHub Pages project sites)
 2. tail packs (R80): files that were fetched one by one are served from verified packs, with the same
    per-file response caching/release semantics as the original network path
 3. tail packs are prefetched in idle network slots during a match load, and their bytes count in the
    real download progress (no time-based progress, still capped at 99 until the first interactive frame)
 4. verified packs are kept in Cache Storage keyed by SHA-256, so a later visit reads them locally;
    a cached pack that fails verification is deleted and fetched again
usage: patch_loader.py <loading-progress.js> [web-host.js]"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
assert 'R79-PF1' not in s, 'already patched'
def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:80], s.count(old))
    s = s.replace(old, new)

# 1. base-path aware keys + helpers
rep("const nativeFetch=window.fetch.bind(window),",
    "const BASE_R80=new URL('.',location.href).pathname,relKeyR80=u=>u.pathname.startsWith(BASE_R80)?u.pathname.slice(BASE_R80.length):u.pathname.replace(/^\\//,'');/*R79-PF1*/\n"
    "const nativeFetch=window.fetch.bind(window),")
rep("const key=u.pathname.replace(/^\\//,'');const packedSource=imageSource(key);if(manifest.imagePacksR78?.lookup?.[packedSource]!==undefined)return new Response(await api.imageBlob(packedSource),{headers:{'Content-Type':/\\.png$/i.test(key)?'image/png':/\\.jpe?g$/i.test(key)?'image/jpeg':'image/webp'}});if(responses.has(key))return (await responses.get(key)).clone();",
    "const key=relKeyR80(u);const packedSource=imageSource(key);const packIndexR80=manifest.imagePacksR78?.lookup?.[packedSource];if(packIndexR80!==undefined&&!(packIndexR80>=tailStartR80()))return new Response(await api.imageBlob(packedSource),{headers:{'Content-Type':/\\.png$/i.test(key)?'image/png':/\\.jpe?g$/i.test(key)?'image/jpeg':'image/webp'}});if(responses.has(key))return (await responses.get(key)).clone();"
    "if(packIndexR80!==undefined){/*R79-PF1 tail pack: same caching and release as the network path*/const work=(async()=>{const blob=await api.imageBlob(packedSource);return new Response(blob,{status:200,headers:{'Content-Type':/\\.png$/i.test(key)?'image/png':/\\.jpe?g$/i.test(key)?'image/jpeg':/\\.webp$/i.test(key)?'image/webp':'application/octet-stream'}})})();responses.set(key,work);work.catch(()=>responses.delete(key));return (await work).clone()}")

# 3a. ledger counts tail-pack bytes as real download work
rep("const paths=[...new Set(manifest.images)],sources=[...new Set([...paths.map(imageSource),...(manifest.visualDependencies?[manifest.visualDependencies.path]:[])])];",
    "const paths=[...new Set(manifest.images)],sources=[...new Set([...paths.map(imageSource),...(manifest.visualDependencies?[manifest.visualDependencies.path]:[]),...tailFilesR80()])];")

# 2/3b. tail helpers, prefetch in idle slots, retained-pack limit 2 -> 3
rep("const packJobsR78=new Map(),packQueueR78=[],settledPacksR79=new Map();let packActiveR78=0;",
    "const packJobsR78=new Map(),packQueueR78=[],settledPacksR79=new Map();let packActiveR78=0;\n"
    "/*R79-PF1*/const tailRequestedR80=new Set(),PACK_CACHE_R80='demon-elves-web-packs-v1';function tailStartR80(){const t=manifest.imagePacksR78?.tailStartR80;return Number.isInteger(t)?t:Infinity}function tailFilesR80(){const s=manifest.imagePacksR78,t=tailStartR80();return s&&t<s.packs.length?s.packs.slice(t).flatMap(p=>p.entries.map(e=>e[0])):[]}\n"
    "function prefetchTailR80(){const s=manifest.imagePacksR78,t=tailStartR80();if(!activeRound||!s||t>=s.packs.length||packActiveR78>=2||packQueueR78.length)return;let pending=0;for(const k of packJobsR78.keys())if(k>=t)pending++;if(pending>=2)return;for(let i=t;i<s.packs.length;i++){if(tailRequestedR80.has(i)||packJobsR78.has(i))continue;packAuditR78.prefetched=(packAuditR78.prefetched||0)+1;getPackR78(i);return}}")
rep("function trimPacksR79(){while(settledPacksR79.size>2){", "function trimPacksR79(){while(settledPacksR79.size>3){")
rep("function pumpPacksR78(){while(packActiveR78<2&&packQueueR78.length){",
    "function pumpPacksR78(){queueMicrotask(prefetchTailR80);while(packActiveR78<2&&packQueueR78.length){")
rep("function getPackR78(index){if(packJobsR78.has(index)){",
    "function getPackR78(index){if(index>=tailStartR80())tailRequestedR80.add(index);if(packJobsR78.has(index)){")

# 4. Cache Storage keyed by SHA-256 (verified on every read)
rep("const r=await nativeFetch(spec.path,{signal:controller.signal,...(coldAudit?{cache:'no-store'}:{})});",
    "const cacheKeyR80=new URL(spec.path+'?sha256='+spec.sha256,location.href).href;let r=null,fromCacheR80=false;if(!coldAudit&&!retryR80&&self.caches){try{r=await (await caches.open(PACK_CACHE_R80)).match(cacheKeyR80)||null;fromCacheR80=!!r}catch(_){r=null}}if(fromCacheR80)packAuditR78.cacheHits=(packAuditR78.cacheHits||0)+1;\n"
    " if(!r)r=await nativeFetch(spec.path,{signal:controller.signal,...(coldAudit?{cache:'no-store'}:{})});")
rep("async function fetchPackR78(index){", "async function fetchPackR78(index,retryR80=false){")
rep("if(sha!==spec.sha256)throw Object.assign(Error('Image pack checksum mismatch'),{code:'G78_PACK_HASH'});",
    "if(sha!==spec.sha256){if(fromCacheR80){task.done();try{await (await caches.open(PACK_CACHE_R80)).delete(cacheKeyR80)}catch(_){}return fetchPackR78(index,true)}throw Object.assign(Error('Image pack checksum mismatch'),{code:'G78_PACK_HASH'});}\n"
    " if(!fromCacheR80&&!coldAudit&&self.caches)caches.open(PACK_CACHE_R80).then(c=>c.put(cacheKeyR80,new Response(blob,{headers:{'Content-Type':'application/octet-stream'}}))).catch(()=>{});")
open(p, 'w', encoding='utf-8').write(s); print('patched', p)

# 5. version label (web-host.js): show R79-PF1 on the home screen so testers can tell the builds apart
if len(sys.argv) > 2:
    hp = sys.argv[2]; h = open(hp, encoding='utf-8').read()
    old = "'网页新画面 R79 · 单人测试'"; assert h.count(old) == 2, h.count(old)
    h = h.replace(old, "'网页新画面 R79-PF1 · 单人测试'"); open(hp, 'w', encoding='utf-8').write(h); print('label patched', hp)
