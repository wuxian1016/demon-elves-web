#!/usr/bin/env python3
# usage: r79run.py <url> <out.json> [timeout]: runs wkrun, samples RSS of the WebKit processes it spawns every 0.5 s, aligns with MARK lines
import subprocess, sys, time, re, json, os, threading
url, out = sys.argv[1], sys.argv[2]; timeout = sys.argv[3] if len(sys.argv) > 3 else '1800'
def snap():
    o = subprocess.run(['ps', '-axo', 'pid=,rss=,time=,comm='], capture_output=True, text=True).stdout
    res = {}
    for line in o.splitlines():
        m = re.match(r'\s*(\d+)\s+(\d+)\s+(\S+)\s+(.*)$', line)
        if not m: continue
        comm = m[4]
        if 'com.apple.WebKit' not in comm: continue
        k = 'GPU' if 'GPU' in comm else 'WebContent' if 'WebContent' in comm else 'Networking' if 'Networking' in comm else 'other'
        res[int(m[1])] = (k, int(m[2]) / 1024)
    return res
before = set(snap())
here = os.path.dirname(os.path.abspath(__file__))
t0 = time.time()
p = subprocess.Popen([os.path.join(here, 'wkrun'), url, timeout, out + '.result'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
lines, marks, samples = [], {}, []
def reader():
    for l in p.stdout:
        l = l.rstrip(); lines.append((round(time.time() - t0, 2), l))
        if l.startswith(('MARK', 'PROG', 'FAILED', 'MEASURE')): print(l, flush=True)
        if l in ('MEASURE_START',) or l.startswith('MARK match'):
            tag = 'measure' if l == 'MEASURE_START' else 'match'
            for pid, (k, mb) in snap().items():
                if pid in before or k not in ('WebContent', 'GPU'): continue
                fp = subprocess.run(['footprint', '-p', str(pid)], capture_output=True, text=True).stdout
                open(out + f'.{tag}.{k}.{pid}.footprint.txt', 'w').write(fp)
threading.Thread(target=reader, daemon=True).start()
fp_samples = []
def fp_loop():
    import re as _re
    while p.poll() is None:
        if any(l[1].startswith('MARK click') for l in lines) and len(fp_samples) < 400:
            for pid, (k, mb) in snap().items():
                if pid in before or k not in ('WebContent', 'GPU'): continue
                o = subprocess.run(['footprint', '-p', str(pid)], capture_output=True, text=True).stdout
                mm = _re.search(r'Footprint: ([\d.]+) (KB|MB|GB)', o)
                if mm:
                    v = float(mm[1]) * {'KB': 1 / 1024, 'MB': 1, 'GB': 1024}[mm[2]]
                    fp_samples.append([round(time.time() - t0, 2), k, round(v)])
        time.sleep(0.7)
threading.Thread(target=fp_loop, daemon=True).start()
while p.poll() is None:
    s = snap(); agg = {}
    for pid, (k, mb) in s.items():
        if pid in before: continue
        agg[k] = agg.get(k, 0) + mb
    samples.append([round(time.time() - t0, 2)] + [round(agg.get(k, 0)) for k in ('WebContent', 'GPU', 'Networking')])
    time.sleep(0.5)
time.sleep(0.5)
res = None
try: res = json.loads(open(out + '.result').read().strip().splitlines()[-1])
except Exception as e: res = {'error': 'no result: ' + str(e)}
peak = {k: max((s[i] for s in samples), default=0) for i, k in ((1, 'WebContent'), (2, 'GPU'), (3, 'Networking'))}
peak['WebContent+GPU'] = max((s[1] + s[2] for s in samples), default=0)
fpk = {}
for t, k, v in fp_samples: fpk[k] = max(fpk.get(k, 0), v)
json.dump({'result': res, 'peakRssMB': peak, 'peakFootprintMB': fpk, 'footprint': fp_samples, 'samples': samples, 'log': [l for l in lines if l[1].startswith(('MARK', 'PROG', 'SEC', 'FAILED', 'MEASURE'))]}, open(out, 'w'), ensure_ascii=False)
print('peak RSS MB', peak, '| peak footprint MB', fpk)
