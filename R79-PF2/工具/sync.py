#!/usr/bin/env python3
"""R79-PF2: bring every integrity record in line with edited files.
usage: sync.py <web dir> <packsrc dir>
 - visual-dependencies-r72.json embeds the text of 84 overlay files: re-embed changed ones, refresh bytes/sha256 records
 - startup packs (startup-packs-r78/r80): rebuild any pack whose entries changed in packsrc (same order), refresh bytes/sha256/offsets,
   and keep the loose copies of R80 tail files identical to the packed bytes
 - startup-manifest.json 'files' sizes (loader progress ledger)"""
import json, os, sys, hashlib
W, SRC = sys.argv[1], sys.argv[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
mp = os.path.join(W, 'startup-manifest.json'); m = json.loads(open(mp, encoding='utf-8').read())
# 1) embedded overlay sources
vd = m['visualDependencies']; vp = os.path.join(W, vd['path']); v = json.loads(open(vp, encoding='utf-8').read())
re_emb = []
for k in list(v['entries'].keys()):
    disk = open(os.path.join(W, k), 'rb').read()
    text = disk.decode('utf-8')
    if v['entries'][k] != text: v['entries'][k] = text; re_emb.append(k)
    vd['entries'][k] = {'bytes': len(disk), 'sha256': sha(disk)}
if re_emb:
    raw = json.dumps(v, ensure_ascii=False, separators=(',', ':')).encode('utf-8'); open(vp, 'wb').write(raw)
raw = open(vp, 'rb').read(); vd['bytes'] = len(raw); vd['sha256'] = sha(raw)
# 2) packs
P = m['imagePacksR78']; rebuilt = []; changed_entries = 0
for p in P['packs']:
    path = os.path.join(W, p['path']); old = open(path, 'rb').read(); dirty = False; parts = []
    for f, o, l in p['entries']:
        new = open(os.path.join(SRC, f), 'rb').read()
        if new != old[o:o + l]: dirty = True; changed_entries += 1
        parts.append((f, new))
    if not dirty: continue
    blob = bytearray(); ents = []
    for f, b in parts: ents.append([f, len(blob), len(b)]); blob += b
    open(path, 'wb').write(blob); p['entries'] = ents; p['bytes'] = len(blob); p['sha256'] = sha(bytes(blob)); rebuilt.append(p['path'])
    for f, b in parts:
        lp = os.path.join(W, f)
        if os.path.isfile(lp) and open(lp, 'rb').read() != b: open(lp, 'wb').write(b)
# 3) sizes
sizes = []
for k, n in list(m['files'].items()):
    for base in (W, SRC):
        f = os.path.join(base, k)
        if os.path.isfile(f):
            s = os.path.getsize(f)
            if s != n: m['files'][k] = s; sizes.append(k)
            break
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
print('re-embedded:', re_emb); print('packs rebuilt:', rebuilt, 'entries changed:', changed_entries); print('sizes updated:', sizes[:20], len(sizes))
