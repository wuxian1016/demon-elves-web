#!/usr/bin/env python3
"""R79-PF1: pack the files a match start fetches one by one (after the R78 startup packs) into verified
byte-identical packs, in first-request order, and register them in startup-manifest.json.
usage: build_tail_packs.py <web dir> <tail-order.json> [pack bytes target=4194304]"""
import json, os, sys, hashlib
W, order_file = sys.argv[1], sys.argv[2]
TARGET = int(sys.argv[3]) if len(sys.argv) > 3 else 4 * 1024 * 1024
mp = os.path.join(W, 'startup-manifest.json')
raw = open(mp, encoding='utf-8').read(); m = json.loads(raw)
spec = m['imagePacksR78']
assert 'tailStartR80' not in spec, 'already packed'
order = [p for p in json.load(open(order_file)) if p not in spec['lookup'] and os.path.isfile(os.path.join(W, p))]
assert len(order) == len(set(order))
out_dir = os.path.join(W, 'startup-packs-r80'); os.makedirs(out_dir, exist_ok=True)
groups, cur, size = [], [], 0
for p in order:
    n = os.path.getsize(os.path.join(W, p))
    if cur and size + n > TARGET: groups.append(cur); cur, size = [], 0
    cur.append(p); size += n
if cur: groups.append(cur)
start = len(spec['packs']); file_sha = {}
for gi, g in enumerate(groups):
    blob = bytearray(); entries = []
    for p in g:
        data = open(os.path.join(W, p), 'rb').read()
        entries.append([p, len(blob), len(data)]); blob += data
        file_sha[p] = hashlib.sha256(data).hexdigest()
    rel = 'startup-packs-r80/%03d.bin' % gi
    open(os.path.join(W, rel), 'wb').write(blob)
    # verify every entry reads back byte-identical
    back = open(os.path.join(W, rel), 'rb').read()
    for p, off, ln in entries: assert back[off:off + ln] == open(os.path.join(W, p), 'rb').read(), p
    spec['packs'].append({'path': rel, 'bytes': len(blob), 'sha256': hashlib.sha256(blob).hexdigest(), 'entries': entries})
    for p, _, _ in entries: spec['lookup'][p] = start + gi
spec['tailStartR80'] = start
m['revisionR79PF1'] = 'R79-PF1 tail packs: %d files in %d packs' % (len(order), len(groups))
compact = '":' in raw[:200] and '", "' not in raw[:2000]
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, separators=(',', ':')) if compact else json.dumps(m, ensure_ascii=False))
json.dump({'order': order, 'files': file_sha, 'packs': [{'path': p['path'], 'bytes': p['bytes'], 'sha256': p['sha256']} for p in spec['packs'][start:]]}, open(os.path.join(os.path.dirname(order_file), 'tail-packs-r80.json'), 'w'), ensure_ascii=False, indent=1)
print('packed', len(order), 'files into', len(groups), 'packs; bytes', sum(os.path.getsize(os.path.join(W, p)) for p in order), '| first pack index', start, '| manifest compact', compact)
