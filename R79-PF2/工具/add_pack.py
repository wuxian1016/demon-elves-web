#!/usr/bin/env python3
"""R79-PF2: register new files as additional tail packs and drop files that are no longer used.
usage: add_pack.py <web> <packsrc> <out-dir-name> <list-of-new-files.txt> [drop-regex]"""
import json, os, sys, hashlib, re
W, SRC, OUTDIR, LIST = sys.argv[1:5]; DROP = re.compile(sys.argv[5]) if len(sys.argv) > 5 else None
TARGET = 4 * 1024 * 1024
sha = lambda b: hashlib.sha256(b).hexdigest()
mp = os.path.join(W, 'startup-manifest.json'); m = json.loads(open(mp, encoding='utf-8').read()); P = m['imagePacksR78']
new = [l.strip() for l in open(LIST) if l.strip()]
assert all(p not in P['lookup'] for p in new), 'already packed'
dropped = []
if DROP:
    for pk in P['packs']:
        keep = [e for e in pk['entries'] if not DROP.search(e[0])]
        if len(keep) == len(pk['entries']): continue
        dropped += [e[0] for e in pk['entries'] if DROP.search(e[0])]
        blob = bytearray(); ents = []
        for f, o, l in keep:
            b = open(os.path.join(SRC, f), 'rb').read(); ents.append([f, len(blob), len(b)]); blob += b
        open(os.path.join(W, pk['path']), 'wb').write(blob); pk['entries'] = ents; pk['bytes'] = len(blob); pk['sha256'] = sha(bytes(blob))
    for f in dropped:
        P['lookup'].pop(f, None); m['files'].pop(f, None)
        lp = os.path.join(W, f)
        if os.path.isfile(lp): os.remove(lp)
os.makedirs(os.path.join(W, OUTDIR), exist_ok=True)
groups, cur, size = [], [], 0
for p in new:
    n = os.path.getsize(os.path.join(SRC, p))
    if cur and size + n > TARGET: groups.append(cur); cur, size = [], 0
    cur.append(p); size += n
if cur: groups.append(cur)
for gi, g in enumerate(groups):
    blob = bytearray(); ents = []
    for p in g:
        b = open(os.path.join(SRC, p), 'rb').read(); ents.append([p, len(blob), len(b)]); blob += b; m['files'][p] = len(b)
    rel = '%s/%03d.bin' % (OUTDIR, gi); open(os.path.join(W, rel), 'wb').write(blob)
    idx = len(P['packs']); P['packs'].append({'path': rel, 'bytes': len(blob), 'sha256': sha(bytes(blob)), 'entries': ents})
    for p in g: P['lookup'][p] = idx
m['revisionR79PF2'] = 'R79-PF2: art and balance changes, see R79-PF2/检查与修改报告.md'
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
print('new packs', len(groups), 'files', len(new), 'dropped', len(dropped))
