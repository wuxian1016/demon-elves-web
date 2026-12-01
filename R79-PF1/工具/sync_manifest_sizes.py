#!/usr/bin/env python3
"""R79-PF1: after editing files, bring startup-manifest.json 'files' sizes (used by the loader's
completeness check) and any sha256 records in sync with the files on disk. usage: sync_manifest_sizes.py <web dir>"""
import json, os, sys, hashlib
W = sys.argv[1]; mp = os.path.join(W, 'startup-manifest.json')
m = json.loads(open(mp, encoding='utf-8').read()); changed = []
for k, v in list(m['files'].items()):
    f = os.path.join(W, k)
    if os.path.isfile(f) and os.path.getsize(f) != v:
        changed.append((k, v, os.path.getsize(f))); m['files'][k] = os.path.getsize(f)
# visual-dependency inventory carries per-file sha256; none of our edited files may be in it
vd = m.get('visualDependencies', {}).get('entries', {})
for k in ('web-host.js', 'loading-progress.js'):
    assert k not in vd, k
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
print('updated sizes:', changed)
