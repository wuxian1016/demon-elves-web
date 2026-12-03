# engine_patch.py: helpers to edit one module inside engine.js (window.ENGINE_MODULES bundle)
import re
def load(path): return open(path, encoding='utf-8').read()
def span(src, name):
    key = '"%s":function(require,module,exports){' % name
    a = src.index(key); b0 = a + len(key)
    m = re.compile(r'\n?"[^"\n]+":function\(require,module,exports\)\{').search(src, b0)
    return a, b0, (m.start() if m else len(src))
def replace_in(src, name, old, new, count=1):
    a, b0, e = span(src, name); body = src[b0:e]
    n = body.count(old)
    if n != count: raise SystemExit('module %s: expected %d occurrence(s), found %d of %r' % (name, count, n, old[:80]))
    return src[:b0] + body.replace(old, new) + src[e:]
