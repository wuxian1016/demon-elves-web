#!/usr/bin/env python3
# usage: throttle_server.py <port> <root> [rtt_ms=60] [MBps=8]
# Static server that emulates a mobile link: fixed latency per request and one shared bandwidth budget.
import sys, os, time, threading, mimetypes
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
PORT, ROOT = int(sys.argv[1]), sys.argv[2]
RTT = (float(sys.argv[3]) if len(sys.argv) > 3 else 60) / 1000
RATE = (float(sys.argv[4]) if len(sys.argv) > 4 else 8) * 1048576
lock = threading.Lock(); state = {'t': time.monotonic(), 'tokens': 0.0}
stats = {'requests': 0, 'bytes': 0}
def take(n):
    while True:
        with lock:
            now = time.monotonic(); state['tokens'] = min(RATE * 0.05, state['tokens'] + (now - state['t']) * RATE); state['t'] = now
            if state['tokens'] >= n: state['tokens'] -= n; return
            need = (n - state['tokens']) / RATE
        time.sleep(min(need, 0.02))
class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def copyfile(self, src, dst):
        while True:
            buf = src.read(32768)
            if not buf: break
            take(len(buf)); dst.write(buf); stats['bytes'] += len(buf)
    def do_GET(self):
        time.sleep(RTT); stats['requests'] += 1
        if self.path.startswith('/__stats'):
            b = (str(stats) + '\n').encode(); self.send_response(200); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b); return
        super().do_GET()
ThreadingHTTPServer.daemon_threads = True
ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
