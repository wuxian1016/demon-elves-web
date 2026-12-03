# After unify.py enlarged a sprite family, scale the pixel-space fields of its manifest so the world size is unchanged.
import json, sys, os
W = sys.argv[1]
def sc(v, k): return [round(x * k, 3) for x in v] if isinstance(v, list) else round(v * k, 3)
# stone v36: s = 116 / scaleBodyHeight; image drawn at its natural size * s
p = os.path.join(W, 'recovered-stone-v36.json'); m = json.load(open(p)); n = 0
for part in ('walk', 'throw'):
    for d, seq in m[part].items():
        for z in seq:
            for f in ('anchor', 'height', 'scaleBodyHeight', 'size'):
                if f in z: z[f] = sc(z[f], 1.65)
            n += 1
m['r79pf2'] = 'cels enlarged x1.65 (edge-preserving) to the common >= 2 px per world unit standard; pixel fields scaled to match'
json.dump(m, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print('stone cels', n)
# mammoth (recovered-minions-r2): k = native.height / move[d][0].height
p = os.path.join(W, 'recovered-minions-r2.json'); m = json.load(open(p)); n = 0
for st, dirs in m['roles']['mammoth'].items():
    for d, seq in dirs.items():
        for z in seq:
            for f in ('anchor', 'height', 'size'):
                if f in z: z[f] = sc(z[f], 1.2)
            n += 1
m.setdefault('r79pf2', {})['mammoth'] = 'cels enlarged x1.2 to the common >= 2 px per world unit standard; pixel fields scaled to match'
m['r79pf2']['edges'] = 'all GIF-cut cels: matte decontaminated + anti-aliased silhouette; bat move cels redrawn without the sack'
json.dump(m, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print('mammoth cels', n)
